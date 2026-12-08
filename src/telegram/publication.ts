import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { listAttachments } from "@/agenda/attachments";
import { listAgendas, statusLabels } from "@/agenda/data";
import { formattedDate, formattedTime, formattedWeek } from "@/agenda/dates";
import { activityLocation } from "@/agenda/validation";
import { db } from "@/db/client";
import { telegramAttempts, telegramGroups, telegramPublications } from "@/db/schema";
import { appOrigin } from "@/ui/app-origin";
import { telegram, TelegramError, type TelegramMessage } from "./client";
import { effectiveSelection, type PublicationSelection } from "./selection";

export const telegramLimit = 4096;

export const publicationLabels: Record<string, string> = {
  pending: "Diproses", sent: "Terkirim", failed: "Gagal", missing: "Pesan tidak tersedia", unknown: "Perlu diperiksa",
};

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const telegramText = (value: string) => value.replace(/[&<>"]/g, (character) => entities[character]);

export function telegramLength(content: string) {
  return content.replace(/<[^>]*>/g, "").replace(/&(?:amp|lt|gt|quot);/g, "x").length;
}

export async function publicationPreview(unit: { id: string; slug: string; name: string }, selection: PublicationSelection) {
  const period = effectiveSelection(selection);
  const picked = selection.mode === "satuan" ? new Set(period.dates) : undefined;
  const entries = picked && !picked.size ? [] : (await listAgendas(unit.id, { start: period.start, end: period.end, q: "" }))
    .filter(({ agenda }) => !picked || picked.has(agenda.eventDate));
  const origin = appOrigin();
  const days = Object.groupBy(await Promise.all(entries.map(async ({ agenda, location }) => ({
    id: agenda.id, title: agenda.title, date: agenda.eventDate, status: agenda.status,
    time: formattedTime(agenda.startTime, agenda.endTime),
    location: location?.name ?? activityLocation(agenda.meetingUrl),
    href: origin + "/unit/" + unit.slug + "/agenda/" + agenda.id,
    attachments: (await listAttachments(unit.id, agenda.id)).flatMap(({ name, shareToken }) =>
      shareToken ? [{ name, href: origin + "/lampiran/" + shareToken }] : []),
  }))), (entry) => entry.date);
  const header = "Agenda " + unit.name + " · " + formattedWeek(period.start, period.end);
  const heading = (value: string) => "<b>" + telegramText(value) + "</b>";
  const link = (href: string, name: string) => '<a href="' + telegramText(href) + '">' + telegramText(name) + "</a>";
  const sections = Object.entries(days).map(([date, rows]) => [
    heading(formattedDate(date)),
    ...(rows ?? []).map((row) => {
      const text = row.time + " · " + row.title + " · " + row.location + " · " + statusLabels[row.status];
      return telegramText(text) + "\n" + [link(row.href, "Detail agenda"), ...row.attachments.map((file) => link(file.href, file.name))].join(" · ");
    }),
  ].join("\n"));
  const content = [heading(header), ...sections.length ? sections : ["Tidak ada agenda pada periode ini."]].join("\n\n");
  const version = createHash("sha256").update(content).digest("hex");
  return { header, days, content, version, period, agendaIds: entries.map(({ agenda }) => agenda.id), tooLong: telegramLength(content) > telegramLimit };
}

export function listTelegramGroups(unitId: string) {
  return db().select().from(telegramGroups).where(eq(telegramGroups.unitId, unitId)).orderBy(telegramGroups.title);
}

export function publicationRows(unitId: string) {
  return db().select({ publication: telegramPublications, group: telegramGroups.title, attempt: telegramAttempts })
    .from(telegramPublications)
    .innerJoin(telegramGroups, eq(telegramPublications.chatId, telegramGroups.chatId))
    .innerJoin(telegramAttempts, eq(telegramAttempts.publicationId, telegramPublications.id))
    .where(eq(telegramPublications.unitId, unitId)).orderBy(desc(telegramAttempts.attemptedAt)).limit(100);
}

export async function publishTelegram(values: {
  unitId: string; chatId: string; period: { start: string; end: string; dates: string[] }; content: string; agendaIds: string[];
}) {
  const { unitId, chatId, period, content, agendaIds } = values;
  if (telegramLength(content) > telegramLimit) return "Pesan ini melebihi batas 4.096 karakter Telegram. Kecilkan rentang atau pilih tanggal tertentu.";
  const database = db();
  const [group] = await database.select().from(telegramGroups)
    .where(and(eq(telegramGroups.chatId, chatId), eq(telegramGroups.unitId, unitId)));
  if (!group) return "Grup tidak tersedia untuk unit ini.";

  // Setiap pengiriman adalah pesan baru dengan riwayatnya sendiri. Admin boleh mengirim ulang kapan saja.
  const publicationId = randomUUID();
  const attemptId = randomUUID();
  await database.batch([
    database.insert(telegramPublications).values({
      id: publicationId, unitId, chatId, periodStart: period.start, periodEnd: period.end, dates: period.dates, state: "pending",
    }),
    database.insert(telegramAttempts).values({ id: attemptId, publicationId, action: "Kirim", state: "pending" }),
  ]);

  let state = "sent";
  let messageId: number | null = null;
  let detail: string | null = null;
  try {
    const message = await telegram<TelegramMessage>("sendMessage", {
      chat_id: chatId, text: content, parse_mode: "HTML", link_preview_options: { is_disabled: true },
    });
    messageId = message.message_id;
  } catch (error) {
    if (error instanceof TelegramError && error.status < 500) {
      state = "failed";
      detail = "Telegram menolak permintaan. Periksa izin bot atau coba lagi.";
    } else {
      state = "unknown";
      detail = "Pengiriman belum terkonfirmasi. Periksa grup sebelum mengirim lagi.";
    }
  }
  await database.batch([
    database.update(telegramPublications).set({ state, messageId, updatedAt: new Date(), ...(state === "sent" ? { agendaIds } : {}) })
      .where(eq(telegramPublications.id, publicationId)),
    database.update(telegramAttempts).set({ state, detail }).where(eq(telegramAttempts.id, attemptId)),
  ]);
  return detail;
}
