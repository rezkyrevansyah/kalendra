import { setTimeout as wait } from "node:timers/promises";
import { commands } from "../src/telegram/chat-intent.ts";

const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret } = process.env;
const origin = new URL(process.env.APP_BASE_URL || "http://localhost:3000").origin;
const url = origin + "/api/telegram/webhook";
const allowed = ["message", "callback_query"];
if (!token || !secret || !/^[\w-]{20,256}$/.test(secret)) throw new Error("Isi token bot dan secret webhook di .env.local.");

async function telegram(method, body = {}) {
  try {
    const response = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
      method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(25_000),
    });
    const data = await response.json();
    if (data.ok) return data.result;
    throw new Error(String(data.error_code));
  } catch {
    throw new Error("Metode Telegram gagal (" + method + ").");
  }
}

const webhook = await telegram("getWebhookInfo");
if (process.argv.includes("commands")) {
  await telegram("setMyCommands", { commands, scope: { type: "all_private_chats" } });
  console.log("Menu perintah Telegram terdaftar untuk chat pribadi.");
} else if (process.argv.includes("register")) {
  if (!url.startsWith("https:")) throw new Error("Webhook Telegram memerlukan APP_BASE_URL yang dapat diakses lewat HTTPS.");
  if (webhook.url && webhook.url !== url) throw new Error("Bot memakai webhook lain. Gunakan bot uji yang sesuai.");
  await telegram("setWebhook", { url, secret_token: secret, allowed_updates: allowed });
  console.log("Webhook Telegram terdaftar.");
} else {
  if (webhook.url) throw new Error("Bot sudah memakai webhook. Jalankan aplikasi di alamat webhook tersebut.");
  let offset;
  console.log("Meneruskan update bot ke aplikasi lokal.");
  for (;;) {
    try {
      const updates = await telegram("getUpdates", { offset, timeout: 18, allowed_updates: allowed });
      for (const update of updates) {
        const response = await fetch(url, {
          method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret },
          body: JSON.stringify(update), signal: AbortSignal.timeout(35_000),
        });
        if (!response.ok) throw new Error("Aplikasi mengembalikan HTTP " + response.status + ".");
        offset = update.update_id + 1;
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : "Update belum diproses.");
      await wait(3000);
    }
  }
}
