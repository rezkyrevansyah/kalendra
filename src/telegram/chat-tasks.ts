import "server-only";

import { z } from "zod";
import { formattedDate } from "@/agenda/dates";
import { listTasks, taskDetail } from "@/follow-up/data";
import { canUpdateTask, taskLabels, type TaskStatus } from "@/follow-up/status";
import { updateTaskProgress } from "@/follow-up/write";
import { telegram, type TelegramMessage } from "./client";
import { status } from "./chat-intent";
import { button, cancelChatActions, chatReply, findChatAction, linkButton, menuButton, saveChatAction, shortText, taskUrl, type ChatMember } from "./chat-session";

const selection = z.object({ taskId: z.uuid(), from: status, to: status });
const confirmation = selection.extend({ note: z.string().max(2000) });
const taskChoice = z.uuid();

export async function showTasks(member: ChatMember, chatId: string) {
  const rows = await listTasks(member.unitId, { assignee: member.userId });
  const lines = rows.slice(0, 8).map(({ task }) =>
    shortText(task.title, 125) + " · " + taskLabels[task.status] + "\nTenggat " + formattedDate(task.dueDate) + "\n" + taskUrl(task.id));
  if (rows.length > lines.length) lines.push("Lihat semua tugas di " + taskUrl());
  await chatReply(chatId, lines.length ? "Tugas saya\n\n" + lines.join("\n\n") : "Belum ada tugas yang ditugaskan ke akun kamu.",
    [[button("Ubah status", "chat:status"), menuButton]]);
}

export async function selectTask(member: ChatMember, chatId: string, query?: string, to?: TaskStatus, edit?: number, offset = 0) {
  const rows = await listTasks(member.unitId, { assignee: member.role === "admin" ? undefined : member.userId });
  const available = rows.filter(({ task }) => task.status !== "selesai");
  const term = query?.toLocaleLowerCase("id-ID");
  const matches = term ? available.filter(({ task }) => task.title.toLocaleLowerCase("id-ID").includes(term)) : available;
  if (term && matches.length === 1) return chooseStatus(member, chatId, matches[0].task.id, to, edit);
  const buttons = matches.slice(offset, offset + 8).map(({ task }) => [
    button(shortText(task.title, 44) + " · " + formattedDate(task.dueDate), "chat:task:" + task.id + ":" + (to ?? "")),
  ]);
  if (matches.length > offset + 8) buttons.push([button(term ? "Lihat semua tugas" : "Lihat berikutnya",
    "chat:status:" + (term ? 0 : offset + 8))]);
  buttons.push([menuButton]);
  const text = matches.length ? "Pilih tugas yang ingin diperbarui." : term ? "Judul itu tidak ditemukan dalam tugas yang bisa kamu ubah."
    : "Tidak ada tugas aktif yang bisa kamu ubah.";
  if (term && !matches.length) buttons.unshift([button("Lihat semua tugas", "chat:status")]);
  await chatReply(chatId, text, buttons, edit);
}

export async function chooseStatus(member: ChatMember, chatId: string, id: string, to?: TaskStatus, edit?: number) {
  const row = await taskDetail(member.unitId, id);
  if (!row || !canUpdateTask(member.role, member.userId, row.task.assigneeId) || row.task.status === "selesai") {
    await chatReply(chatId, "Tugas ini sudah tidak tersedia untuk diperbarui.", [[menuButton]], edit);
    return;
  }
  if (!to) {
    const buttons = status.options.filter((option) => option !== row.task.status)
      .map((option) => [button(taskLabels[option], "chat:task:" + id + ":" + option)]);
    await chatReply(chatId, shortText(row.task.title, 300) + "\nStatus saat ini " + taskLabels[row.task.status] + "\nPilih status baru.", [...buttons, [menuButton]], edit);
    return;
  }
  if (to === row.task.status) {
    await chatReply(chatId, "Tugas sudah berstatus " + taskLabels[to] + ".", [[menuButton]], edit);
    return;
  }
  const picked = { taskId: id, from: row.task.status, to };
  await cancelChatActions(chatId);
  if (to === "kendala") {
    const message = await telegram<TelegramMessage>("sendMessage", {
      chat_id: chatId, text: "Balas pesan ini dengan keterangan kendala untuk " + shortText(row.task.title, 200) + ". Ketik /batal untuk membatalkan.",
      reply_markup: { force_reply: true, input_field_placeholder: "Keterangan kendala" },
    });
    await saveChatAction(chatId, "note", picked, message.message_id);
    return;
  }
  return askConfirmation(chatId, row.task.title, { ...picked, note: "" }, edit);
}

async function askConfirmation(chatId: string, title: string, context: z.infer<typeof confirmation>, edit?: number) {
  const id = await saveChatAction(chatId, "confirm", context);
  const target = context.to === "selesai" ? "Tandai selesai" : "Simpan status";
  await chatReply(chatId, "Ubah tugas " + shortText(title, 250) + " dari " + taskLabels[context.from] + " menjadi " + taskLabels[context.to] + "?"
    + (context.note ? "\n\nKeterangan\n" + context.note : ""),
    [[button(target, "chat:confirm:" + id), button("Batalkan", "chat:cancel:" + id)]], edit);
}

export async function receiveStatusNote(member: ChatMember, chatId: string, message: TelegramMessage) {
  const replyId = message.reply_to_message?.message_id;
  if (!replyId) return false;
  const action = await findChatAction(chatId, "note", { messageId: replyId });
  const picked = selection.safeParse(action?.context);
  if (!action || !picked.success) return false;
  const note = message.text?.trim();
  if (!note || note.length > 2000) {
    await chatReply(chatId, "Balas pesan permintaan kendala dengan 1–2.000 karakter.");
    return true;
  }
  const row = await taskDetail(member.unitId, picked.data.taskId);
  if (!await cancelChatActions(chatId, action.id)) return true;
  if (!row || row.task.status !== picked.data.from || !canUpdateTask(member.role, member.userId, row.task.assigneeId)) {
    await chatReply(chatId, "Status atau akses tugas sudah berubah.", [[menuButton]]);
    return true;
  }
  await askConfirmation(chatId, row.task.title, { ...picked.data, note });
  return true;
}

export async function confirmTask(member: ChatMember, chatId: string, id: string, updateId: number, edit: number) {
  const action = await findChatAction(chatId, "confirm", { id });
  const parsed = confirmation.safeParse(action?.context);
  if (!action || !parsed.success) return false;
  const { taskId, from, to, note } = parsed.data;
  const saved = await updateTaskProgress({
    id: taskId, unitId: member.unitId, actor: member.userId, status: to, note, telegramUpdate: String(updateId),
    confirmation: { id, telegramId: chatId, expected: from },
  });
  const url = taskUrl(taskId);
  const text = saved ? "Status tersimpan sebagai " + taskLabels[to] + "." : "Status atau akses tugas sudah berubah.";
  await chatReply(chatId, text + (url.startsWith("https:") ? "" : "\n" + url),
    [[linkButton("Buka tugas Kalendra", url), menuButton]], edit);
  return true;
}

export function validTaskChoice(value: string) {
  return taskChoice.safeParse(value).success;
}
