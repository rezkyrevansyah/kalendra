import { isoDate, shiftDate, today, week } from "../agenda/dates.ts";

export const maxSpanDays = 62;

export type SelectionMode = "rentang" | "satuan";
export type PublicationSelection = { mode: SelectionMode; start: string; end: string; dates: string[] };

type SelectionInput = { mode?: unknown; mulai?: unknown; sampai?: unknown; tanggal?: unknown };

function spanDays(start: string, end: string) {
  return Math.round((+new Date(`${end}T00:00:00Z`) - +new Date(`${start}T00:00:00Z`)) / 86_400_000) + 1;
}

/**
 * Membaca pilihan tanggal dari query atau form. Mode `rentang` mengirim semua agenda dari tanggal mulai
 * sampai tanggal akhir. Mode `satuan` hanya mengirim tanggal yang dipilih. Rentang dibatasi agar pesan
 * tetap muat dalam satu pesan Telegram dan tidak menarik data tanpa batas.
 */
export function parseSelection(input: SelectionInput): PublicationSelection {
  const mode: SelectionMode = input.mode === "satuan" ? "satuan" : "rentang";
  const start = typeof input.mulai === "string" && isoDate(input.mulai) ? input.mulai : week(today()).start;
  let end = typeof input.sampai === "string" && isoDate(input.sampai) ? input.sampai : shiftDate(start, 6);
  if (end < start) end = start;
  if (spanDays(start, end) > maxSpanDays) end = shiftDate(start, maxSpanDays - 1);
  const requested = Array.isArray(input.tanggal) ? input.tanggal : typeof input.tanggal === "string" ? [input.tanggal] : [];
  const dates = mode === "satuan"
    ? [...new Set(requested.filter((value): value is string => typeof value === "string" && isoDate(value) && value >= start && value <= end))].sort()
    : [];
  return { mode, start, end, dates };
}

/**
 * Pilihan yang benar-benar dikirim dan menjadi identitas publikasi. Pada mode `satuan`, periode
 * mengikuti tanggal terpilih pertama dan terakhir. Pada mode `rentang`, `dates` kosong berarti seluruh rentang.
 */
export function effectiveSelection(selection: PublicationSelection) {
  const { mode, dates } = selection;
  if (mode === "satuan" && dates.length) return { start: dates[0], end: dates[dates.length - 1], dates };
  return { start: selection.start, end: selection.end, dates: [] as string[] };
}

export function eachDate(start: string, end: string) {
  return Array.from({ length: spanDays(start, end) }, (_, index) => shiftDate(start, index));
}

/** Parameter URL untuk membuka halaman kirim dengan pilihan yang sama. */
export function selectionQuery(selection: { start: string; end: string; dates: string[] }) {
  const query = new URLSearchParams({ mode: selection.dates.length ? "satuan" : "rentang", mulai: selection.start, sampai: selection.end });
  for (const date of selection.dates) query.append("tanggal", date);
  if (selection.dates.length) query.set("saring", "1");
  return query;
}
