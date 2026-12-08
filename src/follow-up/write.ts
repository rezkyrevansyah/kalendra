import "server-only";

import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import type { TaskStatus } from "./status";

export async function updateTaskProgress(values: {
  id: string; unitId: string; actor: string; status: TaskStatus; note: string; telegramUpdate?: string; chatId?: string;
  confirmation?: { id: string; telegramId: string; expected: TaskStatus };
}) {
  const { id, unitId, actor, status, note, telegramUpdate, chatId, confirmation } = values;
  const source = telegramUpdate ? "Telegram" : "Web";
  const consume = confirmation ? sql`claimed as (
    delete from telegram_chat_actions a where a.id = ${confirmation.id} and a.kind = 'confirm'
      and a."telegramId" = ${confirmation.telegramId} and a."expiresAt" > now()
      and exists (select 1 from telegram_accounts where "telegramId" = a."telegramId" and "userId" = ${actor})
      and a.context->>'taskId' = ${id} and a.context->>'from' = ${confirmation.expected}
      and a.context->>'to' = ${status} and a.context->>'note' = ${note}
    returning a.id
  ),` : sql``;
  const result = await db().execute<{ id: string }>(sql`
    with ${consume} eligible as materialized (
      select t.id from tasks t join memberships m on m."unitId" = t."unitId"
        and m."userId" = ${actor}
      where t.id = ${id} and t."unitId" = ${unitId}
        and (m.role = 'admin' or t."assigneeId" = ${actor})
        ${confirmation ? sql`and t.status = ${confirmation.expected} and exists (select 1 from claimed)` : sql``}
        and (${source} = 'Web' or t.status <> 'selesai' or ${status} = 'selesai')
        and (${chatId ?? null}::text is null or exists (
          select 1 from telegram_groups g where g."chatId" = ${chatId ?? null} and g."unitId" = t."unitId"
        ))
      for update of t
    ), logged as (
      insert into task_events ("taskId", "actorId", status, note, source, "telegramUpdate")
      select id, ${actor}, ${status}::task_status, ${note}, ${source}, ${telegramUpdate ?? null} from eligible
      on conflict ("telegramUpdate") do nothing returning "taskId"
    )
    update tasks set status = ${status}::task_status, progress = ${note}, "updatedAt" = now()
    where id in (select "taskId" from logged) returning id
  `);
  return result.rows.length > 0;
}
