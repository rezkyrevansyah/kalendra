import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { listAttachments } from "@/agenda/attachments";
import { listAgendas, statusLabels } from "@/agenda/data";
import { formattedDate, formattedTime, formattedWeek } from "@/agenda/dates";
import { activityLocation } from "@/agenda/validation";
import { db } from "@/db/client";
import { telegramAttempts, telegramGroups, telegramPublications } from "@/db/schema";
import { appOrigin } from "@/ui/app-origin";
import { telegram, TelegramError, type TelegramMessage } from "./client";

export const publicationLabels: Record<string, string> = {
  pending: "Diproses", sent: "Terkirim", failed: "Gagal", missing: "Pesan tidak tersedia", unknown: "Perlu diperiksa",
};

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const telegramText = (value: string) => value.replace(/[&<>"]/g, (character) => entities[character]);

export async function publicationPreview(unit: { id: string; slug: string; name: string }, period: { start: string; end: string }) {
  const entries = await listAgendas(unit.id, { ...period, q: "" });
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
  return { header, days, content, version, agendaIds: entries.map(({ agenda }) => agenda.id) };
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
  unitId: string; chatId: string; periodStart: string; content: string; agendaIds: string[]; replace: boolean;
}) {
  const { unitId, chatId, periodStart, content, agendaIds, replace } = values;
  const visibleLength = content.replace(/<[`>]*>/g, "").replace(/&(?:amp|lt|gt|quot);/g, "x").length;
  if (visibleLength > 4096) return "Pesan ini melebihi batas 4.096 karakter Telegram.";
  const database = db();
  const [group] = await database.select().from(telegramGroups)
    .where(and(eq(telegramGroups.chatId, chatId), eq(telegramGroups.unitId, unitId)));
  if (!group) return "Grup tidak tersedia untuk unit ini.";
  const attemptId = randomUUID();
  const claim = await database.execute<{ id: string; message_id: number | null; action: string }>(sql`
    with claimed as (
      insert into telegram_publications ("unitId", "chatId", "periodStart", state, "agendaIds")
      values (${unitId}, ${chatId}, ${periodStart}::date, 'pending', '{}')
      on conflict ("chatId", "periodStart") do update set
        state = 'pending', "updatedAt" = now(),
        "messageId" = case when telegram_publications.state = 'missing' then null else telegram_publications."messageId" end
      where telegram_publications."unitId" = excluded."unitId"
        and (
          telegram_publications.state in ('sent', 'failed')
          or (telegram_publications.state = 'missing' and ${replace})
        )
      returning id, "messageId"
    ), attempt as (
      insert into telegram_attempts (id, "publicationId", action, state)
      select ${attemptId}, id, case when "messageId" is null then 'Kirim' else 'Perbarui' end, 'pending' from claimed
      returning "publicationId", action
    )
    select claimed.id, claimed."messageId" as message_id, attempt.action from claimed join attempt on attempt."publicationId" = claimed.id
  `);
  const [entry] = claim.rows;
  if (!entry) return "Periksa status pengiriman sebelumnya di riwayat publikasi sebelum mencoba lagi.";

  let state = "sent";
  let messageId = entry.message_id;
  let detail: string | null = null;
  try {
    const payload = { chat_id: chatId, text: content, parse_mode: "HTML", link_preview_options: { is_disabled: true } };
    const message = messageId
      ? await telegram<TelegramMessage>("editMessageText", { ...payload, message_id: messageId })
      : await telegram<TelegramMessage>("sendMessage", payload);
    messageId = message.message_id;
  } catch (error) {
    if (error instanceof TelegramError && /message is not modified/i.test(error.message) && messageId) {
      state = "sent";
    } else if (error instanceof TelegramError && error.status < 500) {
      state = messageId && /message to edit not found/i.test(error.message) ? "missing" : "failed";
      detail = state === "missing" ? "Pesan asli tidak ditemukan. Kirim ulang setelah konfirmasi."
        : "Telegram menolak permintaan. Periksa izin bot atau coba lagi.";
    } else {
      state = messageId ? "failed" : "unknown";
      detail = messageId ? "Pembaruan belum terkonfirmasi. Pesan yang sama dapat dicoba lagi."
        : "Pengiriman belum terkonfirmasi. Periksa grup sebelum pengiriman lain.";
    }
  }
  await database.batch([
    database.update(telegramPublications).set({ state, messageId, updatedAt: new Date(), ...(state === "sent" ? { agendaIds } : {}) })
      .where(eq(telegramPublications.id, entry.id)),
    database.update(telegramAttempts).set({ state, detail }).where(eq(telegramAttempts.id, attemptId)),
  ]);
  return detail;
}
