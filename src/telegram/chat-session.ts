import "server-only";

import { and, eq, gt, lt, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { memberships, telegramAccounts, telegramChatActions, units } from "@/db/schema";
import { appOrigin } from "@/ui/app-origin";
import { telegram, TelegramError, type TelegramMessage } from "./client";

export async function chatMember(telegramId: string) {
  const [member] = await db().select({ userId: memberships.userId, unitId: memberships.unitId, role: memberships.role })
    .from(telegramAccounts)
    .innerJoin(memberships, eq(memberships.userId, telegramAccounts.userId))
    .innerJoin(units, eq(units.id, memberships.unitId))
    .where(and(eq(telegramAccounts.telegramId, telegramId), eq(units.slug, "ddit")));
  return member;
}

export type ChatMember = NonNullable<Awaited<ReturnType<typeof chatMember>>>;
export type Button = { text: string } & ({ callback_data: string } | { url: string });
export const button = (text: string, callback_data: string): Button => ({ text, callback_data });
export const menuButton = button("Menu", "chat:menu");
export const accountUrl = () => appOrigin() + "/unit/ddit/pengaturan/akun";
export const taskUrl = (id?: string) => appOrigin() + "/unit/ddit/tindak-lanjut" + (id ? "/" + id : "");
export const shortText = (value: string, limit: number) => value.length > limit ? value.slice(0, limit - 1) + "…" : value;

export function linkButton(text: string, url: string): Button {
  return url.startsWith("https:") ? { text, url } : button(text, "chat:link");
}

export async function chatReply(chatId: string, text: string, buttons: Button[][] = [], edit?: number) {
  const payload = {
    chat_id: chatId, text, link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: buttons },
  };
  if (edit === undefined) return telegram<TelegramMessage>("sendMessage", payload);
  try {
    return await telegram<TelegramMessage>("editMessageText", { ...payload, message_id: edit });
  } catch (error) {
    if (error instanceof TelegramError && /message is not modified/i.test(error.message)) return;
    throw error;
  }
}

type ActionKind = "note" | "confirm" | "jira-page";

export async function saveChatAction(telegramId: string, kind: ActionKind, context: object, messageId?: number) {
  await db().delete(telegramChatActions).where(and(eq(telegramChatActions.telegramId, telegramId), lt(telegramChatActions.expiresAt, new Date())));
  const [action] = await db().insert(telegramChatActions).values({
    telegramId, kind, context, messageId, expiresAt: new Date(Date.now() + 15 * 60_000),
  }).returning({ id: telegramChatActions.id });
  return action.id;
}

export async function findChatAction(telegramId: string, kind: ActionKind, key: { id: string } | { messageId: number }) {
  if ("id" in key && !z.uuid().safeParse(key.id).success) return;
  const [action] = await db().select().from(telegramChatActions).where(and(
    eq(telegramChatActions.telegramId, telegramId), eq(telegramChatActions.kind, kind),
    gt(telegramChatActions.expiresAt, new Date()),
    "id" in key ? eq(telegramChatActions.id, key.id) : eq(telegramChatActions.messageId, key.messageId),
  ));
  return action;
}

export async function cancelChatActions(telegramId: string, id?: string) {
  if (id && !z.uuid().safeParse(id).success) return false;
  const rows = await db().delete(telegramChatActions).where(and(
    eq(telegramChatActions.telegramId, telegramId), inArray(telegramChatActions.kind, ["note", "confirm"]),
    id ? eq(telegramChatActions.id, id) : undefined,
  )).returning({ id: telegramChatActions.id });
  return rows.length > 0;
}
