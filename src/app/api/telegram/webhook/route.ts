import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { handleTelegramUpdate } from "@/telegram/updates";

const id = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const sender = z.object({ id: id.positive() });
const chat = z.object({ id, type: z.string(), title: z.string().optional() });
const message = z.object({ message_id: id, chat, from: sender.optional(), text: z.string().optional(),
  reply_to_message: z.object({ message_id: id }).optional(),
});
const update = z.object({
  update_id: id, message: message.optional(),
  callback_query: z.object({ id: z.string(), from: sender, data: z.string().optional(), message: message.optional() }).optional(),
});

export async function POST(request: Request) {
  const expected = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET ?? "");
  const actual = Buffer.from(request.headers.get("x-telegram-bot-api-secret-token") ?? "");
  if (!expected.length || expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return new Response(null, { status: 401 });
  }
  const body = update.safeParse(await request.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  await handleTelegramUpdate(body.data);
  return new Response(null, { status: 204 });
}
