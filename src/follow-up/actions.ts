"use server";

import { sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { isoDate } from "@/agenda/dates";
import type { FormState } from "@/agenda/actions";
import { notesWorkspace, workspace } from "@/auth/server";
import { db } from "@/db/client";
import { taskDetail } from "./data";
import { taskLabels, type TaskStatus } from "./status";
import { updateTaskProgress } from "./write";

export async function saveResult(slug: string, agendaId: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit, user } = await notesWorkspace(slug);
  if (!z.uuid().safeParse(agendaId).success) notFound();
  const value = z.object({ conclusion: z.string().trim().min(1).max(10_000), decisions: z.string().trim().max(10_000) })
    .safeParse({ conclusion: form.get("conclusion"), decisions: form.get("decisions") });
  if (!value.success) return { error: "Isi kesimpulan dan batasi setiap catatan hingga 10.000 karakter." };
  const result = await db().execute<{ id: string }>(sql`
    insert into agenda_results ("agendaId", "unitId", conclusion, decisions, "noFollowUp", "updatedBy")
    select id, "unitId", ${value.data.conclusion}, ${value.data.decisions},
      (${form.get("noFollowUp") === "yes"} and not exists (select 1 from tasks t where t."agendaId" = a.id)), ${user.id}
    from agendas a where a.id = ${agendaId} and a."unitId" = ${unit.id} and a.status = 'terlaksana'
    on conflict ("agendaId") do update set conclusion = excluded.conclusion, decisions = excluded.decisions,
      "noFollowUp" = excluded."noFollowUp", "updatedAt" = now(), "updatedBy" = excluded."updatedBy"
    returning "agendaId" as id
  `);
  if (!result.rows.length) return { error: "Tandai agenda terlaksana sebelum mencatat hasilnya." };
  redirect("/unit/" + slug + "/hasil/" + agendaId);
}

export async function saveTask(slug: string, id: string | null, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await notesWorkspace(slug);
  const parsed = z.object({
    agenda: z.uuid(), title: z.string().trim().min(1).max(200), expected: z.string().trim().min(1).max(4000),
    assignee: z.string().min(1).max(128), due: z.string().refine(isoDate),
  }).safeParse({ agenda: form.get("agenda"), title: form.get("title"), expected: form.get("expected"), assignee: form.get("assignee"), due: form.get("due") });
  if (!parsed.success) return { error: "Lengkapi agenda asal, judul, PIC, tenggat, dan hasil yang diharapkan." };
  const value = parsed.data;
  const valid = sql`exists (select 1 from memberships m where m."unitId" = ${unit.id} and m."userId" = ${value.assignee})`;
  if (id && !z.uuid().safeParse(id).success) notFound();
  const statement = id ? sql`
    update tasks set title = ${value.title}, expected = ${value.expected}, "assigneeId" = ${value.assignee}, "dueDate" = ${value.due}, "updatedAt" = now()
    where id = ${id} and "unitId" = ${unit.id} and "agendaId" = ${value.agenda} and ${valid} returning id
  ` : sql`
    with created as (
      insert into tasks ("unitId", "agendaId", title, expected, "assigneeId", "dueDate")
      select a."unitId", a.id, ${value.title}, ${value.expected}, ${value.assignee}, ${value.due}::date
      from agendas a where a.id = ${value.agenda} and a."unitId" = ${unit.id} and a.status = 'terlaksana' and ${valid}
      returning id, "agendaId"
    ), reconciled as (
      update agenda_results set "noFollowUp" = false where "agendaId" in (select "agendaId" from created)
    )
    select id from created
  `;
  const { rows: [task] } = await db().execute<{ id: string }>(statement);
  if (!task) return { error: "PIC atau agenda terlaksana ini tidak tersedia di unit." };
  redirect("/unit/" + slug + "/tindak-lanjut/" + task.id);
}

export async function saveProgress(slug: string, id: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit, user } = await workspace(slug);
  const row = await taskDetail(unit.id, id);
  if (!row) notFound();
  const status = form.get("status");
  const note = String(form.get("note") ?? "").trim();
  if (typeof status !== "string" || !Object.hasOwn(taskLabels, status) || note.length > 2000 || (status === "kendala" && !note))
    return { error: "Isi status dan keterangan kendala. Maksimal 2.000 karakter." };
  if (!await updateTaskProgress({ id, unitId: unit.id, actor: user.id, status: status as TaskStatus, note }))
    return { error: "Akun ini tidak berwenang memperbarui progres tugas." };
  redirect("/unit/" + slug + "/tindak-lanjut/" + id + "?progres=1");
}
