import { formattedDate, formattedLongRange, formattedTime } from "../agenda/dates.ts";

type MessageStatus = "terjadwal" | "terlaksana" | "batal";

export type MessageItem = {
  id: string;
  title: string;
  date: string;
  status: MessageStatus;
  startTime: string | null;
  endTime: string | null;
  location: { kind: "place" | "online"; text: string };
  href: string;
  attachments: { name: string; href: string }[];
};

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (value: string) => value.replace(/[&<>"]/g, (character) => entities[character]);
const bold = (value: string) => "<b>" + escape(value) + "</b>";

const hourClocks = ["🕛", "🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚"];
const halfClocks = ["🕧", "🕜", "🕝", "🕞", "🕟", "🕠", "🕡", "🕢", "🕣", "🕤", "🕥", "🕦"];

/** Emoji jam yang paling dekat dengan jam mulai, dibulatkan ke 30 menit. Agenda seharian memakai kalender. */
export function clockEmoji(startTime: string | null) {
  if (!startTime) return "🗓";
  const rounded = Math.round((Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3, 5))) / 30) * 30;
  const index = Math.floor(rounded / 60) % 12;
  return rounded % 60 ? halfClocks[index] : hourClocks[index];
}

const statusLines: Partial<Record<MessageStatus, string>> = {
  terlaksana: "✅ Terlaksana",
  batal: "🔴 <b>DIBATALKAN</b>",
};

const rule = "━".repeat(20);
const divider = "\n\n" + "┈".repeat(20) + "\n\n";

function itemBlock(item: MessageItem) {
  const time = formattedTime(item.startTime, item.endTime);
  return [
    clockEmoji(item.startTime) + " " + bold(time),
    bold(item.title),
    (item.location.kind === "place" ? "📍 " : "💻 ") + escape(item.location.text),
    ...(statusLines[item.status] ? [statusLines[item.status]!] : []),
    "",
    // URL polos: Telegram menjadikannya tautan yang bisa dipencet, sedangkan teks bertautan tidak selalu bisa.
    "↗ Lihat detail agenda:",
    escape(item.href),
    ...item.attachments.flatMap((file) => ["", "📎 " + escape(file.name), escape(file.href)]),
  ].join("\n");
}

/**
 * Pesan agenda dalam HTML Telegram (hanya tag b, i, dan a). Seluruh teks dinamis di-escape di sini,
 * sehingga hasilnya aman dipakai juga untuk pratinjau di web.
 */
export function agendaMessage(values: { unitName: string; start: string; end: string; items: MessageItem[] }) {
  const { unitName, start, end, items } = values;
  const header = ["📅 " + bold("AGENDA " + unitName.toLocaleUpperCase("id-ID")), "<i>" + escape(formattedLongRange(start, end)) + "</i>"].join("\n");
  const days = Object.entries(Object.groupBy(items, (item) => item.date)).map(([date, rows]) =>
    bold(formattedDate(date).toLocaleUpperCase("id-ID")) + "\n\n" + (rows ?? []).map(itemBlock).join(divider));
  return header + "\n\n" + rule + "\n\n" + (days.length ? days.join(divider) : "Tidak ada agenda pada pilihan ini.");
}

/** Panjang yang dihitung Telegram: teks tampil tanpa tag, dengan entitas dihitung satu karakter. */
export function telegramLength(content: string) {
  return content.replace(/<[^>]*>/g, "").replace(/&(?:amp|lt|gt|quot);/g, "x").length;
}
