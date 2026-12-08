import Link from "next/link";
import { sql } from "drizzle-orm";
import { Plus, Users } from "lucide-react";
import { workspace } from "@/auth/server";
import { roleLabels } from "@/auth/roles";
import { getParticipants } from "@/agenda/data";
import { DetailRow, TabbedPageHeader } from "@/agenda/ui";
import { db } from "@/db/client";
import { ScrollTable } from "@/ui/scroll-table";
import { SettingsTabs } from "./tabs";

export default async function Settings({ params, searchParams }: PageProps<"/unit/[slug]/pengaturan">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit, user } = await workspace(slug);
  const admin = unit.role === "admin";
  const base = `/unit/${slug}/pengaturan`;
  const [directory, members] = await Promise.all([
    getParticipants(unit.id),
    admin ? db().execute<{ id: string; name: string; email: string; role: keyof typeof roleLabels }>(sql`
      select u.id, u.name, u.email, m.role from memberships m join neon_auth."user" u on u.id::text = m."userId"
      where m."unitId" = ${unit.id} order by u.name`).then((result) => result.rows) : [{ id: user.id, name: user.name, email: user.email, role: unit.role }],
  ]);
  const groups = directory.filter(({ kind }) => kind === "grup");
  const individuals = directory.filter(({ kind }) => kind === "individu");

  return <>
    <TabbedPageHeader title="Anggota dan grup" subtitle="Atur peserta dan peran di unit ini."
      tabs={<SettingsTabs base={base} active="anggota" admin={admin} />} actions={admin &&
      <Link className="button primary" href={`${base}/anggota/baru`}><Plus size={16} />Tambah anggota</Link>} />
    {query.tambah && <p className="notice" role="status">{query.tambah === "anggota" ? "Anggota ditambahkan." : "Peserta ditambahkan."}</p>}
    <ScrollTable label="Tabel anggota unit"><table><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th></tr></thead><tbody>
      {members.map((member) => <tr key={member.id}><th scope="row">{member.name}</th><td>{member.email}</td><td>{roleLabels[member.role]}</td><td><span className="status status-aktif">Aktif</span></td></tr>)}
    </tbody></table></ScrollTable>
    <section className="panel detail-panel"><h2>Grup peserta</h2>
      {groups.map((group) => <DetailRow key={group.id} title={group.name} description={unit.name} icon={<Users size={17} />} />)}
      {!groups.length && <p className="muted">Belum ada grup peserta.</p>}
      {admin && <div><Link className="button" href={`${base}/peserta/baru?jenis=grup`}><Plus size={16} />Buat grup peserta</Link></div>}
    </section>
    {(individuals.length > 0 || admin) && <section className="panel detail-panel"><h2>Peserta individu</h2>
      {individuals.map((entry) => <DetailRow key={entry.id} title={entry.name} description={unit.name} icon={<Users size={17} />} />)}
      {admin && <div><Link className="button" href={`${base}/peserta/baru`}><Plus size={16} />Tambah peserta</Link></div>}
    </section>}
  </>;
}
