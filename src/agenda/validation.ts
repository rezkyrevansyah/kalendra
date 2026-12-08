import { z } from "zod";
import { formattedDate, isoDate } from "./dates.ts";

export const maxAgendaBatch = 30;

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Masukkan waktu yang valid.").nullable();
export const httpsUrl = z.url({ protocol: /^https$/ });

const fields = z.object({
  title: z.string().trim().min(1, "Judul agenda wajib diisi.").max(160, "Judul maksimal 160 karakter."),
  kind: z.enum(["daring", "luring", "hibrida"]),
  startTime: clock,
  endTime: clock,
  meetingUrl: httpsUrl.max(1500, "Link rapat terlalu panjang.").nullable(),
  locationId: z.uuid().nullable(),
  room: z.string().trim().max(120, "Detail ruangan maksimal 120 karakter.").nullable(),
  participantIds: z.array(z.uuid()).max(100, "Maksimal 100 peserta atau grup per agenda."),
});
export type Activity = z.infer<typeof fields>;

export function readActivity(form: FormData, prefix = "") {
  const get = (key: string) => form.get(prefix + key);
  const nullable = (key: string) => {
    const value = get(key);
    return typeof value === "string" ? value.trim() || null : value;
  };
  const kind = get("kind");
  return fields.superRefine((input, context) => {
    if (input.endTime && (!input.startTime || input.endTime <= input.startTime)) {
      context.addIssue({ code: "custom", path: ["endTime"], message: "Jam selesai harus setelah jam mulai." });
    }
    if (input.kind !== "daring" && !input.locationId) {
      context.addIssue({ code: "custom", path: ["locationId"], message: "Pilih lokasi untuk kegiatan luring atau hibrida." });
    }
    if (input.kind !== "luring" && !input.meetingUrl) {
      context.addIssue({ code: "custom", path: ["meetingUrl"], message: "Masukkan link rapat untuk kegiatan daring atau hibrida." });
    }
  }).safeParse({
    title: get("title"), kind,
    startTime: nullable("startTime"), endTime: nullable("endTime"),
    meetingUrl: kind === "luring" ? null : nullable("meetingUrl"),
    locationId: kind === "daring" ? null : nullable("locationId"),
    room: kind === "daring" ? null : nullable("room"),
    participantIds: [...new Set(form.getAll(prefix + "participantIds"))],
  });
}

export function readDates(form: FormData, single: boolean) {
  return z.array(z.string().refine(isoDate, "Pilih tanggal yang valid."))
    .min(1, "Pilih setidaknya satu tanggal.").max(single ? 1 : maxAgendaBatch, single ? "Pilih satu tanggal." : `Pilih maksimal ${maxAgendaBatch} tanggal.`)
    .safeParse([...new Set(form.getAll("eventDate"))].sort());
}

export function readAgendaBatch(form: FormData) {
  const keys = z.array(z.string().regex(/^\d{1,9}$/)).min(1).max(maxAgendaBatch).safeParse(form.getAll("agendaRow"));
  if (!keys.success || new Set(keys.data).size !== keys.data.length) return { error: `Isi 1 sampai ${maxAgendaBatch} agenda.` };

  const entries: { activity: Activity; eventDate: string; files: FormDataEntryValue[] }[] = [];
  const positions = new Map<string, number>();
  for (const key of keys.data) {
    const prefix = `agenda.${key}.`;
    const dates = form.getAll(prefix + "eventDate");
    const eventDate = dates[0];
    if (dates.length !== 1 || typeof eventDate !== "string" || !isoDate(eventDate)) return { error: "Pilih tanggal yang valid untuk setiap agenda." };
    const position = (positions.get(eventDate) ?? 0) + 1;
    positions.set(eventDate, position);
    const parsed = readActivity(form, prefix);
    if (!parsed.success) return { error: `${formattedDate(eventDate, true)} · Agenda ${position}. ${parsed.error.issues[0].message}` };
    entries.push({ activity: parsed.data, eventDate, files: form.getAll(prefix + "attachmentFileId") });
  }
  return { entries };
}

export function mapsLink(name: string, address: string, url: string | null) {
  return url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`;
}

export function activityLocation(url: string | null) {
  return url && URL.canParse(url) && new URL(url).hostname === "meet.google.com" ? "Google Meet" : "Rapat daring";
}
