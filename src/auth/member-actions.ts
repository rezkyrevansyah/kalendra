"use server";

import { sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import type { FormState } from "@/agenda/actions";
import { adminWorkspace } from "./server";

export async function addMember(slug: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const values = z.object({ email: z.email(), role: z.enum(["admin", "notulis", "pic", "koordinator", "anggota"]) })
    .safeParse({ email: String(form.get("email") ?? "").trim(), role: form.get("role") });
  if (!values.success) return { error: "Isi email dan pilih peran yang valid." };
  const { email, role } = values.data;
  const result = await db().execute(sql`
    insert into memberships ("unitId", "userId", role)
    select ${unit.id}::uuid, id::text, ${role}::unit_role from neon_auth."user" where lower(email) = lower(${email})
    on conflict do nothing returning "userId"
  `);
  if (!result.rows.length) return { error: "Akun belum terdaftar atau sudah menjadi anggota. Periksa email di daftar anggota." };
  redirect(`/unit/${slug}/pengaturan?tambah=anggota`);
}
