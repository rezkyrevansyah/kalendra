import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const args = z.tuple([
  z.email(),
  z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  z.string().trim().min(1).max(120),
  z.enum(["admin", "notulis", "pic", "koordinator", "anggota"]),
]).safeParse(process.argv.slice(2));
const url = process.env.DATABASE_URL_UNPOOLED;

async function run() {
  if (!args.success || !url) {
    throw new Error('Siapkan DATABASE_URL_UNPOOLED lalu jalankan npm run db:member -- <email> <slug-unit> "<nama unit>" <peran>.');
  }
  const [email, slug, name, role] = args.data;
  const sql = neon(url);
  const [membership] = await sql`
    with identity as (
      select id from neon_auth."user" where lower(email) = lower(${email})
    ), unit as (
      insert into units (slug, name) select ${slug}, ${name} from identity
      on conflict (slug) do update set slug = excluded.slug returning id
    )
    insert into memberships ("unitId", "userId", role)
    select unit.id, identity.id, ${role}::unit_role from unit cross join identity
    on conflict ("userId", "unitId") do update set role = excluded.role
    returning role
  `;
  if (!membership) throw new Error("Email belum terdaftar di Neon Auth pada branch ini.");
  console.log(`Akses unit ${slug} disimpan dengan peran ${membership.role}.`);
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Gagal menyimpan akses unit.");
  process.exitCode = 1;
});
