"use server";

import { and, eq, notInArray } from "drizzle-orm";
import { redirect, notFound } from "next/navigation";
import type { FormState } from "@/agenda/actions";
import { formattedDate } from "@/agenda/dates";
import { adminWorkspace } from "@/auth/server";
import { db } from "@/db/client";
import { telegramGroups, telegramTaskShares } from "@/db/schema";
import { taskDetail, unitMembers } from "@/follow-up/data";
import { appOrigin } from "@/ui/app-origin";
import { telegram, TelegramError, type TelegramMessage } from "./client";

export async function shareTask(slug: string, id: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const chatId = form.get("chatId");
  if (typeof chatId !== "string" || !/^-\d{1,16}$/.test(chatId)) return { error: "Pilih grup Telegram yang terhubung." };
  const [row, [group], members] = await Promise.all([
    taskDetail(unit.id, id),
    db().select().from(telegramGroups).where(and(eq(telegramGroups.unitId, unit.id), eq(telegramGroups.chatId, chatId))),
    unitMembers(unit.id),
  ]);
  if (!row) notFound();
  if (!group) return { error: "Grup ini tidak terhubung ke unit." };
  const database = db();
  const [claim] = await database.insert(telegramTaskShares).values({ taskId: id, chatId, state: "pending" })
    .onConflictDoUpdate({
      target: [telegramTaskShares.taskId, telegramTaskShares.chatId],
      set: { state: "pending", updatedAt: new Date() },
      setWhere: notInArray(telegramTaskShares.state, ["pending", "unknown"]),
    }).returning();
  if (!claim) return { error: "Status pengiriman sebelumnya perlu diperiksa di grup." };
  const path = "/unit/" + slug + "/tindak-lanjut/" + id;
  const name = members.find(({ id }) => id === row.task.assigneeId)?.name ?? "Akun tidak aktif";
  const origin = appOrigin();
  const payload = {
    chat_id: chatId, text: row.task.title + "\nPIC: " + name + " · Tenggat " + formattedDate(row.task.dueDate, true),
    reply_markup: { inline_keyboard: [
      ...(origin.startsWith("https:") ? [[{ text: "Buka tugas", url: origin + path }]] : []),
      [{ text: "Selesai", callback_data: "done:" + id }, { text: "Ada Kendala", callback_data: "blocked:" + id }],
    ] },
  };
  let messageId = claim.messageId;
  let state = "sent";
  try {
    const message = messageId
      ? await telegram<TelegramMessage>("editMessageText", { ...payload, message_id: messageId })
      : await telegram<TelegramMessage>("sendMessage", payload);
    messageId = message.message_id;
  } catch (error) {
    if (!(messageId && error instanceof TelegramError && /message is not modified/i.test(error.message))) {
      state = messageId || (error instanceof TelegramError && error.status < 500) ? "failed" : "unknown";
    }
  }
  await database.update(telegramTaskShares).set({ messageId, state, updatedAt: new Date() })
    .where(and(eq(telegramTaskShares.taskId, id), eq(telegramTaskShares.chatId, chatId)));
  if (state !== "sent") return { error: state === "unknown" ? "Pengiriman belum terkonfirmasi. Periksa grup." : "Ringkasan belum dapat dikirim." };
  redirect(path + "?telegram=1");
}
