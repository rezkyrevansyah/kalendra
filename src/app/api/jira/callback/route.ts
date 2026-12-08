import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { adminWorkspace } from "@/auth/server";
import { connectJira } from "@/jira/oauth";
import { appOrigin } from "@/ui/app-origin";

const stateCookie = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,64}$/), nonce: z.string().length(43), userId: z.string() });

export async function GET(request: NextRequest) {
  let state: z.infer<typeof stateCookie>;
  try { state = stateCookie.parse(JSON.parse(request.cookies.get("kalendra_jira_state")?.value ?? "")); }
  catch { return new Response(null, { status: 400 }); }
  if (request.nextUrl.searchParams.get("state") !== state.nonce) return new Response(null, { status: 400 });
  const { unit, user } = await adminWorkspace(state.slug);
  if (user.id !== state.userId) return new Response(null, { status: 403 });
  const code = request.nextUrl.searchParams.get("code");
  let success = false;
  if (code) {
    try { await connectJira(unit.id, code, user.id); success = true; } catch { /* Pengguna dapat memulai otorisasi baru. */ }
  }
  const response = NextResponse.redirect(appOrigin() + "/unit/" + state.slug + "/pengaturan/integrasi" + (success ? "" : "?jira=gagal"));
  response.cookies.set("kalendra_jira_state", "", { path: "/api/jira/callback", maxAge: 0 });
  return response;
}
