import "server-only";

import { eq, lt } from "drizzle-orm";
import { db } from "@/db/client";
import { telegramUpdateReceipts } from "@/db/schema";
import { consumePairing, pairingCommand } from "./pairing";
import { telegram, type TelegramMessage, type TelegramUpdate } from "./client";
import { privateChatCallback, privateChatMessage, showChatMenu } from "./chat";
import { chatMember } from "./chat-session";

async function processUpdate(update: TelegramUpdate) {
  if (update.callback_query) {
    const callback = update.callback_query;
    const message = callback.message;
    if (message?.chat.type === "private" && callback.from.id === message.chat.id) {
      return privateChatCallback(callback, message);
    }
    // Tombol Selesai dan Ada Kendala pada pesan tugas lama sudah tidak dipakai. Beri tahu agar tidak menggantung.
    return void await telegram("answerCallbackQuery", { callback_query_id: callback.id, show_alert: true,
      text: "Tindak lanjut sekarang dikelola dari halaman detail agenda di Kalendra." }).catch(() => undefined);
  }
  const message = update.message;
  if (!message) return;
  const reply = (text: string) => telegram("sendMessage", { chat_id: message.chat.id, text }).catch(() => undefined);
  const pairing = await consumePairing(message);
  if (pairing) {
    await reply(pairing);
    if (message.chat.type === "private") {
      const id = String(message.chat.id);
      await showChatMenu(id, await chatMember(id));
    }
    return;
  }
  if (message.chat.type !== "private" || message.from?.id !== message.chat.id) return;
  return privateChatMessage(message);
}

export async function handleTelegramUpdate(update: TelegramUpdate) {
  const message = update.message;
  if (!update.callback_query && (!message || (message.chat.type !== "private" && !pairingCommand(message)))) return;
  const id = String(update.update_id);
  const database = db();
  const [receipt] = await database.insert(telegramUpdateReceipts).values({ id }).onConflictDoNothing().returning({ id: telegramUpdateReceipts.id });
  if (!receipt) return;
  try {
    if (update.update_id % 100 === 0) {
      await database.delete(telegramUpdateReceipts).where(lt(telegramUpdateReceipts.receivedAt, new Date(Date.now() - 7 * 86_400_000)));
    }
    await processUpdate(update);
  } catch (error) {
    await database.delete(telegramUpdateReceipts).where(eq(telegramUpdateReceipts.id, id));
    throw error;
  }
}
