import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { jiraConnections } from "@/db/schema";
import { appOrigin } from "@/ui/app-origin";

const scope = [
  "offline_access", "read:jira-work", "write:jira-work", "read:jira-user",
  "read:board-scope:jira-software", "read:board-scope.admin:jira-software",
  "write:board-scope:jira-software", "read:issue-details:jira", "read:project:jira",
].join(" ");

const tokenPayload = z.object({ access_token: z.string(), refresh_token: z.string(), expires_in: z.number().positive() });
type Tokens = { access: string; refresh: string; expiresAt: number };
const config = () => ({ id: process.env.JIRA_CLIENT_ID, secret: process.env.JIRA_CLIENT_SECRET });
const callback = () => appOrigin() + "/api/jira/callback";
const cipherKey = () => {
  const secret = config().secret;
  if (!secret) throw new Error("OAuth Jira belum dikonfigurasi.");
  return createHash("sha256").update("Kalendra Jira OAuth " + secret).digest();
};

export function consentUrl(state: string) {
  const { id, secret } = config();
  if (!id || !secret) return;
  const params = new URLSearchParams({ audience: "api.atlassian.com", client_id: id, scope, redirect_uri: callback(), state, response_type: "code", prompt: "consent" });
  return "https://auth.atlassian.com/authorize?" + params;
}

async function tokenRequest(values: object): Promise<Tokens> {
  const { id, secret } = config();
  if (!id || !secret) throw new Error("OAuth Jira belum dikonfigurasi.");
  const response = await fetch("https://auth.atlassian.com/oauth/token", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(9000),
    headers: { "content-type": "application/json" }, body: JSON.stringify({ ...values, client_id: id, client_secret: secret }),
  });
  if (!response.ok) throw new Error("Otorisasi Jira ditolak.");
  const token = tokenPayload.parse(await response.json());
  return { access: token.access_token, refresh: token.refresh_token, expiresAt: Date.now() + token.expires_in * 1000 };
}

function encrypt(tokens: Tokens) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cipherKey(), iv);
  const content = Buffer.concat([cipher.update(JSON.stringify(tokens)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), content]).toString("base64url");
}

function decrypt(value: string): Tokens {
  const input = Buffer.from(value, "base64url");
  const cipher = createDecipheriv("aes-256-gcm", cipherKey(), input.subarray(0, 12));
  cipher.setAuthTag(input.subarray(12, 28));
  return JSON.parse(Buffer.concat([cipher.update(input.subarray(28)), cipher.final()]).toString("utf8")) as Tokens;
}

export async function connectJira(unitId: string, code: string, authorizedBy: string) {
  const tokens = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: callback() });
  const secret = encrypt(tokens);
  await db().insert(jiraConnections).values({ unitId, secret, authorizedBy }).onConflictDoUpdate({
    target: jiraConnections.unitId, set: { secret, authorizedBy, refreshingUntil: null, updatedAt: new Date() },
  });
}

export async function jiraAccess(unitId: string, authorizedBy?: string) {
  const database = db();
  const [row] = await database.select().from(jiraConnections).where(and(eq(jiraConnections.unitId, unitId),
    authorizedBy ? eq(jiraConnections.authorizedBy, authorizedBy) : undefined));
  if (!row) return;
  const tokens = decrypt(row.secret);
  if (tokens.expiresAt > Date.now() + 30_000) return tokens.access;
  const now = new Date();
  const lease = new Date(Date.now() + 30_000);
  const [current] = await database.update(jiraConnections).set({ refreshingUntil: lease }).where(and(
    eq(jiraConnections.unitId, unitId), eq(jiraConnections.secret, row.secret),
    or(isNull(jiraConnections.refreshingUntil), lt(jiraConnections.refreshingUntil, now)),
  )).returning({ unitId: jiraConnections.unitId });
  if (!current) throw new Error("Koneksi Jira sedang diperbarui. Coba lagi.");
  const owned = and(eq(jiraConnections.unitId, unitId), eq(jiraConnections.secret, row.secret), eq(jiraConnections.refreshingUntil, lease));
  try {
    const refreshed = await tokenRequest({ grant_type: "refresh_token", refresh_token: tokens.refresh });
    await database.update(jiraConnections).set({ secret: encrypt(refreshed), refreshingUntil: null, updatedAt: new Date() }).where(owned);
    return refreshed.access;
  } catch {
    await database.update(jiraConnections).set({ refreshingUntil: null }).where(owned);
    throw new Error("Hubungkan ulang akun Jira untuk melanjutkan.");
  }
}
