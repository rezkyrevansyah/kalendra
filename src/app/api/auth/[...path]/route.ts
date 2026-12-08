import type { NextRequest } from "next/server";
import { auth } from "@/auth/server";

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, context: Context) {
  if ((await context.params).path.join("/") !== "get-session") return new Response(null, { status: 404 });
  return auth().handler().GET(request, context);
}

export async function POST(request: NextRequest, context: Context) {
  const path = (await context.params).path.join("/");
  if (!["sign-in/email", "sign-out"].includes(path)) return new Response(null, { status: 404 });
  return auth().handler().POST(request, context);
}
