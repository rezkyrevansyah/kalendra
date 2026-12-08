import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { adminWorkspace } from "@/auth/server";
import { consentUrl } from "@/jira/oauth";
import { appOrigin } from "@/ui/app-origin";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("unit");
  if (!slug || !/^[a-z0-9-]{1,64}$/.test(slug)) return new Response(null, { status: 400 });
  const { user } = await adminWorkspace(slug);
  const nonce = randomBytes(32).toString("base64url");
  const url = consentUrl(nonce);
  if (!url) return new Response("OAuth Jira belum dikonfigurasi.", { status: 503 });
  const response = NextResponse.redirect(url);
  response.cookies.set("kalendra_jira_state", JSON.stringify({ nonce, slug, userId: user.id }), {
    path: "/api/jira/callback", httpOnly: true, sameSite: "lax", secure: appOrigin().startsWith("https:"), maxAge: 600,
  });
  return response;
}
