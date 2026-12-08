import "server-only";

export type TelegramChat = { id: number; type: string; title?: string };
export type TelegramMessage = { message_id: number; chat: TelegramChat; from?: { id: number }; text?: string; reply_to_message?: { message_id: number } };
export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: { id: string; from: { id: number }; data?: string; message?: TelegramMessage };
};

export class TelegramError extends Error {
  constructor(readonly status: number, description: string) {
    super(description);
  }
}

export async function telegram<T>(method: string, body: object = {}): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !/^\d+:[\w-]+$/.test(token)) throw new TelegramError(401, "Token bot belum dikonfigurasi.");
  const url = "https://api.telegram.org/bot" + token + "/" + method;
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const result = await response.json() as { ok: boolean; result?: T; error_code?: number; description?: string };
  if (!result.ok) throw new TelegramError(result.error_code ?? response.status, result.description ?? "Telegram menolak permintaan.");
  return result.result as T;
}

export function telegramUsername() {
  const value = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");
  return value && /^\w{5,32}$/.test(value) ? Promise.resolve(value)
    : telegram<{ username: string }>("getMe").then((bot) => bot.username).catch(() => undefined);
}
