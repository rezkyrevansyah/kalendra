import "server-only";
import { cache } from "react";
import { createNeonAuth } from "@neon/auth/next/server";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/db/client";
import { memberships, units } from "@/db/schema";
import { returnPath } from "./return-path";

let client: ReturnType<typeof createNeonAuth> | undefined;

export function auth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) throw new Error("Konfigurasi Neon Auth belum diisi.");
  return (client ??= createNeonAuth({ baseUrl, cookies: { secret } }));
}

export const session = cache(async () => {
  await connection();
  const { data, error } = await auth().getSession();
  if (error && error.status >= 500) throw new Error("Layanan masuk sedang tidak tersedia.");
  return data?.user;
});

export const workspace = cache(async (slug?: string) => {
  const user = await session();
  if (!user) {
    const target = slug && returnPath((await headers()).get("x-kalendra-return-path"));
    redirect(target ? `/masuk?${new URLSearchParams({ kembali: target })}` : "/masuk");
  }

  const available = await db().select({ id: units.id, slug: units.slug, name: units.name, role: memberships.role })
    .from(memberships).innerJoin(units, eq(memberships.unitId, units.id))
    .where(eq(memberships.userId, user.id)).orderBy(units.name);
  if (!available.length) redirect("/akses");

  const unit = slug ? available.find((entry) => entry.slug === slug) : available[0];
  if (!unit) notFound();
  return { user, unit, available };
});

export async function adminWorkspace(slug: string) {
  const context = await workspace(slug);
  if (context.unit.role !== "admin") notFound();
  return context;
}

export async function notesWorkspace(slug: string) {
  const context = await workspace(slug);
  if (context.unit.role !== "admin" && context.unit.role !== "notulis") notFound();
  return context;
}
