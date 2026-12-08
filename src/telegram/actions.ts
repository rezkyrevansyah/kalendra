"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { adminWorkspace, workspace } from "@/auth/server";
import { agendaPath } from "@/agenda/data";
import { isoDate, week } from "@/agenda/dates";
import type { FormState } from "@/agenda/actions";
import { db } from "@/db/client";
import { telegramAccounts, telegramPublications } from "@/db/schema";
import { telegram, type TelegramUpdate } from "./client";
import { consumePairing, makePairing, pairingCommand, pairingConfirmed } from "./pairing";
import { publicationPreview, publishTelegram } from "./publication";

export async function startPairing(slug: string, purpose: "group" | "account") {
  const { unit, user } = await (purpose === "group" ? adminWorkspace(slug) : workspace(slug));
  return makePairing(unit.id, user.id, purpose);
}

export async function checkPairing(slug: string, purpose: "group" | "account", code: string): Promise<FormState> {
  const { unit, user } = await (purpose === "group" ? adminWorkspace(slug) : workspace(slug));
  if (!/^[\w-]{20}$/.test(code)) return { error: "Kode tidak valid." };
  const base = "/unit/" + slug + "/pengaturan";
  const target = base + (purpose === "group" ? "/integrasi" : "/akun");
  if (await pairingConfirmed(unit.id, user.id, purpose, code)) redirect(target);
  try {
    const webhook = await telegram<{ url: string }>("getWebhookInfo");
    if (!webhook.url) {
      const updates = await telegram<TelegramUpdate[]>("getUpdates", { allowed_updates: ["message", "callback_query"], limit: 100 });
      const message = updates.find((update) => {
        const message = update.message;
        if (!message) return false;
        const command = pairingCommand(message);
        return command?.[2] === code && command[1] === (purpose === "group" ? "hubungkan" : "start");
      })?.message;
      if (message) await consumePairing(message);
    }
  } catch {
    return { error: "Telegram belum dapat diperiksa. Coba lagi." };
  }
  if (!await pairingConfirmed(unit.id, user.id, purpose, code))
    return { error: "Kode belum terverifikasi. Periksa perintah, grup, dan masa berlaku kode." };
  redirect(target);
}

export async function unlinkTelegram(slug: string) {
  const { user } = await workspace(slug);
  await db().delete(telegramAccounts).where(eq(telegramAccounts.userId, user.id));
  redirect("/unit/" + slug + "/pengaturan/akun");
}

export async function publishAgenda(slug: string, start: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const chatId = form.get("chatId");
  if (!isoDate(start) || typeof chatId !== "string" || !/^-\d{1,16}$/.test(chatId)) return { error: "Pilihan grup atau periode tidak valid." };
  const replace = form.get("replace") === "yes";
  const preview = await publicationPreview(unit, week(start));
  if (form.get("version") !== preview.version) return { error: "Isi agenda atau lampiran berubah. Muat ulang pratinjau sebelum mengirim." };
  if (!preview.agendaIds.length) {
    const [previous] = await db().select({ id: telegramPublications.id }).from(telegramPublications).where(and(
      eq(telegramPublications.unitId, unit.id), eq(telegramPublications.chatId, chatId), eq(telegramPublications.periodStart, start),
    ));
    if (!previous) return { error: "Belum ada agenda untuk dikirim pada periode ini." };
  }
  const error = await publishTelegram({ unitId: unit.id, chatId, periodStart: start, content: preview.content, agendaIds: preview.agendaIds, replace });
  if (error) return { error };
  redirect(agendaPath(slug) + "/publikasi");
}
