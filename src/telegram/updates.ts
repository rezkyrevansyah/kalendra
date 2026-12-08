import "server-only";

import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { memberships, tasks, telegramAccounts, telegramGroups, telegramPrompts, telegramUpdateReceipts } from "@/db/schema";
import { updateTaskProgress } from "@/follow-up/write";
import { consumePairing, pairingCommand } from "./pairing";
import { telegram, type TelegramMessage, type TelegramUpdate } from "./client";
import { privateChatCallback, privateChatMessage, showChatMenu } from "./chat";
import { chatMember } from "./chat-session";

async function authorizedTask(telegramId: string, taskId: string, chatId?: string) {
  const [row] = await db().select({ task: tasks, userId: telegramAccounts.userId })
    .from(telegramAccounts)
    .innerJoin(memberships, eq(memberships.userId, telegramAccounts.userId))
    .innerJoin(tasks, and(eq(tasks.id, taskId), eq(tasks.unitId, memberships.unitId)))
    .where(and(eq(telegramAccounts.telegramId, telegramId),
      sql`(${memberships.role} = 'admin' or ${tasks.assigneeId} = ${telegramAccounts.userId})`,
      chatId ? sql`exists (select 1 from ${telegramGroups} where "chatId" = ${chatId} and "unitId" = ${tasks.unitId})` : undefined));
  return row;
}

async function handleCallback(update: TelegramUpdate, callback: NonNullable<TelegramUpdate["callback_query"]>) {
  const match = /^(done|blocked):([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})$/i.exec(callback.data ?? "");
  const chat = callback.message?.chat;
  const telegramId = String(callback.from.id);
  if (!match || !chat || !["group", "supergroup"].includes(chat.type)) return;
  const echo = (text: string) => telegram("answerCallbackQuery", { callback_query_id: callback.id, text, show_alert: true }).catch(() => undefined);
  const row = await authorizedTask(telegramId, match[2], String(chat.id));
  if (!row) { await echo("Hubungkan akun Kalendra. Hanya PIC tugas atau admin berwenang yang dapat memperbarui status."); return; }
  if (row.task.status === "selesai") { await echo("Tugas sudah selesai."); return; }
  if (match[1] === "blocked") {
    try {
      const message = await telegram<TelegramMessage>("sendMessage", { chat_id: telegramId,
        text: "Balas pesan ini dengan keterangan kendala untuk tugas " + row.task.title,
        reply_markup: { force_reply: true, input_field_placeholder: "Keterangan kendala" },
      });
      const expiresAt = new Date(Date.now() + 15 * 60_000);
      const values = { taskId: row.task.id, expiresAt, messageId: message.message_id };
      await db().insert(telegramPrompts).values({ telegramId, ...values })
        .onConflictDoUpdate({ target: telegramPrompts.telegramId, set: values });
      await echo("Kirim keterangan melalui chat pribadi dengan bot.");
    } catch {
      await echo("Buka chat bot lewat Akun saya dan tekan Mulai, lalu coba lagi.");
    }
    return;
  }
  const saved = await updateTaskProgress({
    id: row.task.id, unitId: row.task.unitId, actor: row.userId, status: "selesai", note: "",
    telegramUpdate: String(update.update_id), chatId: String(chat.id),
  });
  await echo(saved ? "Status diperbarui di Kalendra." : "Status sudah diproses atau akses berubah.");
}

async function processUpdate(update: TelegramUpdate) {
  if (update.callback_query) {
    const callback = update.callback_query;
    const message = callback.message;
    if (message?.chat.type === "private" && callback.from.id === message.chat.id) {
      return privateChatCallback(update.update_id, callback, message);
    }
    return handleCallback(update, callback);
  }
  const message = update.message;
  if (!message) return;
  const reply = (text: string) => telegram("sendMessage", { chat_id: message.chat.id, text }).catch(() => undefined);
  const pairing = await consumePairing(message);
  if (pairing) {
    await reply(pairing);
    if (message.chat.type === "private") {
      const id = String(message.chat.id);
      await showChatMenu(id, await chatMember(id));
    }
    return;
  }
  if (message.chat.type !== "private" || message.from?.id !== message.chat.id) return;
  if (!message.text || message.text.startsWith("/") || !message.reply_to_message) return privateChatMessage(message);
  const telegramId = String(message.from.id);
  const [prompt] = await db().select().from(telegramPrompts).where(and(eq(telegramPrompts.telegramId, telegramId), gt(telegramPrompts.expiresAt, new Date())));
  if (!prompt?.messageId || prompt.messageId !== message.reply_to_message.message_id) return privateChatMessage(message);
  const note = message.text.trim();
  if (!note || note.length > 2000) { await reply("Isi keterangan kendala dalam 1–2.000 karakter."); return; }
  const row = await authorizedTask(telegramId, prompt.taskId);
  if (!row) { await reply("Tugas ini sudah tidak tersedia untuk akun kamu."); return; }
  const saved = await updateTaskProgress({
    id: row.task.id, unitId: row.task.unitId, actor: row.userId, status: "kendala", note, telegramUpdate: String(update.update_id),
  });
  await db().delete(telegramPrompts).where(and(eq(telegramPrompts.telegramId, telegramId), eq(telegramPrompts.taskId, prompt.taskId), eq(telegramPrompts.expiresAt, prompt.expiresAt)));
  await reply(saved ? "Kendala tercatat di Kalendra." : "Status sudah diproses atau akses berubah.");
}

export async function handleTelegramUpdate(update: TelegramUpdate) {
  const message = update.message;
  if (!update.callback_query && (!message || (message.chat.type !== "private" && !pairingCommand(message)))) return;
  const id = String(update.update_id);
  const database = db();
  const [receipt] = await database.insert(telegramUpdateReceipts).values({ id }).onConflictDoNothing().returning({ id: telegramUpdateReceipts.id });
  if (!receipt) return;
  try {
    if (update.update_id % 100 === 0) {
      await database.delete(telegramUpdateReceipts).where(lt(telegramUpdateReceipts.receivedAt, new Date(Date.now() - 7 * 86_400_000)));
    }
    await processUpdate(update);
  } catch (error) {
    await database.delete(telegramUpdateReceipts).where(eq(telegramUpdateReceipts.id, id));
    throw error;
  }
}
