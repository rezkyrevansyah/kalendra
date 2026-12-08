import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { listAttachments } from "@/agenda/attachments";
import { listAgendas } from "@/agenda/data";
import { activityLocation } from "@/agenda/validation";
import { db } from "@/db/client";
import { telegramAttempts, telegramGroups, telegramPublications } from "@/db/schema";
import { appOrigin } from "@/ui/app-origin";
import { telegram, TelegramError, type TelegramMessage } from "./client";
import { agendaMessage, telegramLength, type MessageItem } from "./message";
import { effectiveSelection, type PublicationSelection } from "./selection";

export const telegramLimit = 4096;

export const publicationLabels: Record<string, string> = {
  pending: "Diproses", sent: "Terkirim", failed: "Gagal", missing: "Pesan tidak tersedia", unknown: "Perlu diperiksa",
};

export async function publicationPreview(unit: { id: string; slug: string; name: string }, selection: PublicationSelection) {
  const period = effectiveSelection(selection);
  const picked = selection.mode === "satuan" ? new Set(period.dates) : undefined;
  const entries = picked && !picked.size ? [] : (await listAgendas(unit.id, { start: period.start, end: period.end, q: "" }))
    .filter(({ agenda }) => !picked || picked.has(agenda.eventDate));
  const origin = appOrigin();
  const items: MessageItem[] = await Promise.all(entries.map(async ({ agenda, location }) => ({
    id: agenda.id, title: agenda.title, date: agenda.eventDate, status: agenda.status,
    startTime: agenda.startTime, endTime: agenda.endTime,
    location: location ? { kind: "place", text: location.name } : { kind: "online", text: activityLocation(agenda.meetingUrl) },
    href: origin + "/unit/" + unit.slug + "/agenda/" + agenda.id,
    attachments: (await listAttachments(unit.id, agenda.id)).flatMap(({ name, shareToken }) =>
      shareToken ? [{ name, href: origin + "/lampiran/" + shareToken }] : []),
  })));
  const content = agendaMessage({ unitName: unit.name, start: period.start, end: period.end, items });
  const version = createHash("sha256").update(content).digest("hex");
  return {
    content, version, period, agendaIds: items.map(({ id }) => id), dayCount: new Set(items.map(({ date }) => date)).size,
    tooLong: telegramLength(content) > telegramLimit,
  };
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
