import "server-only";

import { listAgendas } from "@/agenda/data";
import { formattedDate, formattedTime, shiftDate, today, week } from "@/agenda/dates";
import { appOrigin } from "@/ui/app-origin";
import { telegram, type TelegramMessage, type TelegramUpdate } from "./client";
import { interpretChat } from "./chat-gemini";
import { backlog, commands, issueKey, parseCommand, period, status, type ChatIntent } from "./chat-intent";
import { showJira } from "./chat-jira";
import { accountUrl, button, cancelChatActions, chatMember, chatReply, linkButton, menuButton, shortText, type ChatMember } from "./chat-session";
import { chooseStatus, confirmTask, receiveStatusNote, selectTask, showTasks, validTaskChoice } from "./chat-tasks";

const keyboard = [
  [button("Lihat agenda", "chat:agenda"), button("Tugas saya", "chat:tugas")],
  [button("Lihat backlog Jira", "chat:backlog:all"), button("Ubah status tugas", "chat:status")],
  [button("Bantuan", "chat:bantuan")],
];
const agendaButtons = [
  [button("Hari ini", "chat:agenda:hari-ini"), button("Besok", "chat:agenda:besok"), button("Minggu ini", "chat:agenda:minggu-ini")],
  [menuButton],
];
const help = commands.map(({ command, description }) => "/" + command + " · " + description).join("\n")
  + "\n\nCoba ketik “Agenda besok apa aja?” atau “Tandai tugas Periksa ringkasan sebagai selesai.”";

export async function showChatMenu(chatId: string, member: ChatMember | undefined, edit?: number) {
  if (!member) {
    const url = accountUrl();
    return chatReply(chatId, "Hubungkan akun Kalendra untuk melihat agenda dan tugas DDIT." + (url.startsWith("https:") ? "" : "\n" + url),
      [[linkButton("Hubungkan akun Kalendra", url)]], edit);
  }
  return chatReply(chatId, "Halo. Saya bisa menampilkan agenda DDIT, membaca backlog Jira, dan membantu memperbarui status tugas Kalendra. Pilih menu atau ketik pertanyaan.", keyboard, edit);
}

async function answerIntent(member: ChatMember, chatId: string, intent: ChatIntent, edit?: number) {
  switch (intent.name) {
    case "agenda": {
      if (!intent.period) return chatReply(chatId, "Pilih periode agenda DDIT.", agendaButtons, edit);
      const date = intent.period === "besok" ? shiftDate(today(), 1) : today();
      const range = intent.period === "minggu-ini" ? week(date) : { start: date, end: date };
      const rows = await listAgendas(member.unitId, { ...range, q: "", status: "terjadwal" });
      const agendaUrl = appOrigin() + "/unit/ddit/agenda";
      const lines = rows.slice(0, 8).map(({ agenda, location }) => formattedDate(agenda.eventDate) + " · "
        + formattedTime(agenda.startTime, agenda.endTime) + "\n" + shortText(agenda.title, 125) + " · "
        + shortText(location?.name ?? "Lokasi belum dicatat", 75) + "\n" + agendaUrl + "/" + agenda.id);
      if (rows.length > lines.length) lines.push("Lihat semua agenda di " + agendaUrl + "?minggu=" + range.start);
      const caption = { "hari-ini": "Agenda DDIT hari ini", besok: "Agenda DDIT besok", "minggu-ini": "Agenda DDIT minggu ini" }[intent.period];
      return chatReply(chatId, caption + "\n\n" + (lines.length ? lines.join("\n\n") : "Tidak ada agenda terjadwal."), agendaButtons, edit);
    }
    case "tugas": return showTasks(member, chatId);
    case "status": return selectTask(member, chatId, intent.task, intent.to, edit);
    case "backlog": return showJira(member, chatId, { filter: intent.filter }, edit);
    case "jira": return showJira(member, chatId, { key: intent.key }, edit);
    case "bantuan": return chatReply(chatId, help, keyboard, edit);
  }
}

export async function privateChatMessage(message: TelegramMessage) {
  const chatId = String(message.chat.id);
  const member = await chatMember(chatId);
  if (!member) return showChatMenu(chatId, member);
  const text = message.text?.trim();
  const command = text?.startsWith("/") ? parseCommand(text) : undefined;
  if (command?.name === "start") return showChatMenu(chatId, member);
  if (command?.name === "batal") {
    const cancelled = await cancelChatActions(chatId);
    return chatReply(chatId, cancelled ? "Perubahan dibatalkan." : "Tidak ada perubahan yang menunggu konfirmasi.", [[menuButton]]);
  }
  if (command?.name === "jira-help") return chatReply(chatId, "Sertakan nomor issue, misalnya /jira KUJ-1.", [[menuButton]]);
  if (command) return answerIntent(member, chatId, command);
  if (!text?.startsWith("/") && await receiveStatusNote(member, chatId, message)) return;
  if (!text) return chatReply(chatId, "Ketik pertanyaan atau pilih menu di bawah.", keyboard);
  const intent = !text.startsWith("/") ? await interpretChat(text) : undefined;
  if (intent) return answerIntent(member, chatId, intent);
  return chatReply(chatId, "Coba “Agenda besok” atau pilih salah satu menu.", keyboard);
}

export async function privateChatCallback(updateId: number, callback: NonNullable<TelegramUpdate["callback_query"]>, message: TelegramMessage) {
  const chatId = String(message.chat.id);
  const [prefix, action, argument, target] = (callback.data ?? "").split(":");
  const echo = (text?: string) => telegram("answerCallbackQuery", { callback_query_id: callback.id, ...(text ? { text } : {}) }).catch(() => undefined);
  if (prefix !== "chat") { await echo("Tombol sudah tidak tersedia."); return; }
  const member = await chatMember(chatId);
  const edit = message.message_id;
  if (action === "link") { await echo("Buka tautan Kalendra di browser pada perangkat yang menjalankan aplikasi."); return; }
  if (action === "confirm" && member) {
    const saved = await confirmTask(member, chatId, argument, updateId, edit);
    await echo(saved ? undefined : "Konfirmasi sudah dipakai, dibatalkan, atau kedaluwarsa.");
    return;
  }
  await echo();
  if (!member || action === "menu") return showChatMenu(chatId, member, edit);
  if (action === "cancel") {
    const cancelled = argument && await cancelChatActions(chatId, argument);
    return chatReply(chatId, cancelled ? "Perubahan dibatalkan." : "Konfirmasi ini sudah tidak berlaku.", [[menuButton]], edit);
  }
  if (action === "task" && validTaskChoice(argument)) return chooseStatus(member, chatId, argument, status.safeParse(target).data, edit);
  if (action === "jira-page") return showJira(member, chatId, { action: argument }, edit);
  if (action === "status") {
    const offset = /^\d{1,5}$/.test(argument) ? Number(argument) : 0;
    return selectTask(member, chatId, undefined, undefined, edit, offset);
  }
  if (action === "agenda") return answerIntent(member, chatId, { name: "agenda", period: period.safeParse(argument).data }, edit);
  if (action === "jira" && issueKey.safeParse(argument).success) return showJira(member, chatId, { key: argument }, edit);
  if (action === "backlog") {
    const retry = /^([01])([01])([01])$/.exec(argument);
    const filter = backlog.parse({ high: argument === "high" || retry?.[1] === "1",
      unassigned: argument === "unassigned" || retry?.[2] === "1", bugs: retry?.[3] === "1" });
    return showJira(member, chatId, { filter }, edit);
  }
  if (action === "tugas" || action === "bantuan") return answerIntent(member, chatId, { name: action }, edit);
  return chatReply(chatId, "Tombol sudah tidak tersedia.", [[menuButton]], edit);
}
