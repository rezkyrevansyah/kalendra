import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { telegramCodes } from "@/db/schema";
import type { TelegramMessage } from "./client";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export async function makePairing(unitId: string, userId: string, purpose: "group" | "account") {
  const code = randomBytes(15).toString("base64url");
  await db().insert(telegramCodes).values({
    digest: hash(code), unitId, userId, purpose, expiresAt: new Date(Date.now() + 10 * 60_000),
  });
  return code;
}

export function pairingCommand(message: TelegramMessage) {
  return /^\/(hubungkan|start)(?:@\w+)? ([\w-]{20})$/.exec(message.text?.trim() ?? "");
}

export async function pairingConfirmed(unitId: string, userId: string, purpose: "group" | "account", code: string) {
  const [row] = await db().select({ confirmed: telegramCodes.confirmed }).from(telegramCodes).where(and(
    eq(telegramCodes.digest, hash(code)), eq(telegramCodes.unitId, unitId), eq(telegramCodes.userId, userId),
    eq(telegramCodes.purpose, purpose), gt(telegramCodes.expiresAt, new Date()),
  ));
  return row?.confirmed === true;
}

export async function consumePairing(message: TelegramMessage) {
  const command = pairingCommand(message);
  if (!command) return;
  const [, action, code] = command;
  const digest = hash(code);
  if (action === "hubungkan" && ["group", "supergroup"].includes(message.chat.type)) {
    const result = await db().execute<{ id: string }>(sql`
      with claimed as materialized (
        select c.digest, c."unitId" from telegram_codes c join memberships m
          on m."userId" = c."userId" and m."unitId" = c."unitId" and m.role = 'admin'
        where c.digest = ${digest} and c.purpose = 'group' and c."expiresAt" > now() and not c.confirmed
        for update of c
      ), linked as (
        insert into telegram_groups ("chatId", "unitId", title)
        select ${String(message.chat.id)}, "unitId", ${message.chat.title || "Grup Telegram"} from claimed
        on conflict ("chatId") do update set title = excluded.title where telegram_groups."unitId" = excluded."unitId"
        returning "chatId"
      )
      update telegram_codes c set confirmed = true from claimed, linked where c.digest = claimed.digest returning linked."chatId" as id
    `);
    return result.rows.length ? "Grup terhubung ke Kalendra." : "Kode tidak berlaku atau grup sudah terhubung ke unit lain.";
  }

  if (action === "start" && message.chat.type === "private" && message.from?.id === message.chat.id) {
    const result = await db().execute<{ id: string }>(sql`
      with claimed as materialized (
        select c.digest, c."userId" from telegram_codes c join memberships m
          on m."userId" = c."userId" and m."unitId" = c."unitId"
        where c.digest = ${digest} and c.purpose = 'account' and c."expiresAt" > now() and not c.confirmed
        for update of c
      ), linked as (
        insert into telegram_accounts ("userId", "telegramId")
        select "userId", ${String(message.from.id)} from claimed
        on conflict do nothing returning "userId"
      )
      update telegram_codes c set confirmed = true from claimed, linked where c.digest = claimed.digest returning linked."userId" as id
    `);
    return result.rows.length ? "Akun terhubung ke Kalendra." : "Kode tidak berlaku atau akun sudah terhubung.";
  }
}
