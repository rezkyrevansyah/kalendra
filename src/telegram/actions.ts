"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminWorkspace, workspace } from "@/auth/server";
import { agendaPath } from "@/agenda/data";
import type { FormState } from "@/agenda/actions";
import { db } from "@/db/client";
import { telegramAccounts, telegramGroups } from "@/db/schema";
import { telegram, TelegramError, type TelegramChat, type TelegramUpdate } from "./client";
import { consumePairing, makePairing, pairingCommand, pairingConfirmed } from "./pairing";
import { listTelegramGroups, publicationPreview, publishTelegram } from "./publication";
import { parseSelection } from "./selection";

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

/** Mengambil nama grup terbaru dari Telegram dan memperbarui nama yang tersimpan di sistem. */
export async function refreshGroupNames(slug: string): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const groups = await listTelegramGroups(unit.id);
  let changed = 0;
  const unreachable: string[] = [];
  for (const group of groups) {
    try {
      const chat = await telegram<TelegramChat>("getChat", { chat_id: group.chatId });
      if (chat.title && chat.title !== group.title) {
        await db().update(telegramGroups).set({ title: chat.title }).where(and(eq(telegramGroups.chatId, group.chatId), eq(telegramGroups.unitId, unit.id)));
        changed++;
      }
    } catch (error) {
      // 400 atau 403: bot sudah dikeluarkan dari grup atau grup berpindah ke ID baru. Lainnya: gangguan sementara.
      if (!(error instanceof TelegramError) || error.status >= 500 || error.status === 401 || error.status === 429)
        return { error: "Telegram belum dapat diperiksa. Coba lagi sebentar lagi." };
      unreachable.push(group.title);
    }
  }
  if (unreachable.length) return { error: "Bot tidak dapat mengakses " + unreachable.join(", ") + ". Pastikan bot masih menjadi anggota grup, atau hubungkan grup lagi." };
  redirect("/unit/" + slug + "/pengaturan/integrasi?telegram=" + (changed ? "diperbarui" : "terbaru"));
}

export type PublishState = { error: string } | { sent: true } | null;

export async function publishAgenda(slug: string, _state: PublishState, form: FormData): Promise<PublishState> {
  const { unit } = await adminWorkspace(slug);
  const chatId = form.get("chatId");
  if (typeof chatId !== "string" || !/^-\d{1,16}$/.test(chatId)) return { error: "Pilihan grup tidak valid." };
  const selection = parseSelection({ mode: form.get("mode"), mulai: form.get("mulai"), sampai: form.get("sampai"), tanggal: form.getAll("tanggal") });
  if (selection.mode === "satuan" && !selection.dates.length) return { error: "Pilih minimal satu tanggal untuk dikirim." };
  const preview = await publicationPreview(unit, selection);
  if (form.get("version") !== preview.version) return { error: "Isi agenda atau lampiran berubah. Muat ulang pratinjau sebelum mengirim." };
  if (!preview.agendaIds.length) return { error: "Belum ada agenda untuk dikirim pada pilihan tanggal ini." };
  const error = await publishTelegram({ unitId: unit.id, chatId, period: preview.period, content: preview.content, agendaIds: preview.agendaIds });
  if (error) return { error };
  revalidatePath(agendaPath(slug) + "/publikasi");
  return { sent: true };
}
