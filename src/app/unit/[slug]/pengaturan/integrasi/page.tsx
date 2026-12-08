import Link from "next/link";
import { Cloud, Plus, Send } from "lucide-react";
import { adminWorkspace } from "@/auth/server";
import { DetailRow, TabbedPageHeader } from "@/agenda/ui";
import { listTelegramGroups } from "@/telegram/publication";
import { db } from "@/db/client";
import { jiraConnections } from "@/db/schema";
import { eq } from "drizzle-orm";
import { SettingsTabs } from "../tabs";

export default async function Integrations({ params, searchParams }: PageProps<"/unit/[slug]/pengaturan/integrasi">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const base = "/unit/" + slug + "/pengaturan";
  const [groups, [jira]] = await Promise.all([listTelegramGroups(unit.id),
    db().select({ unitId: jiraConnections.unitId }).from(jiraConnections).where(eq(jiraConnections.unitId, unit.id))]);
  return <>
    <TabbedPageHeader title="Integrasi" subtitle="Kelola koneksi untuk unit aktif."
      tabs={<SettingsTabs base={base} active="integrasi" admin />} />
    {query.jira === "gagal" && <p className="error" role="alert">Koneksi Jira belum berhasil. Coba lagi dari halaman ini.</p>}
    <div className="integration-grid">
      <section className="panel detail-panel form-stack"><h2>Telegram</h2>
        <div><span className={"status " + (groups.length ? "status-aktif" : "status-terjadwal")}>{groups.length ? "Terhubung" : "Belum terhubung"}</span></div>
        {groups.map((group) => <DetailRow key={group.chatId} title={group.title} description="Grup publikasi" icon={<Send size={16} />} />)}
        <div><Link className="button" href={base + "/integrasi/telegram"}><Plus size={16} />Hubungkan grup</Link></div>
      </section>
      <section className="panel detail-panel form-stack"><h2>Jira Cloud</h2>
        <div><span className={"status " + (jira ? "status-aktif" : "status-terjadwal")}>{jira ? "Terhubung" : "Belum terhubung"}</span></div>
        <p className="muted">Hubungkan akun Atlassian yang memiliki akses ke board DDIT.</p>
        <div>{process.env.JIRA_CLIENT_ID && process.env.JIRA_CLIENT_SECRET
          ? <Link prefetch={false} className="button primary" href={"/api/jira/connect?unit=" + encodeURIComponent(slug)}><Cloud size={16} />{jira ? "Hubungkan ulang Jira" : "Hubungkan Jira"}</Link>
          : <p className="muted">OAuth Jira belum dikonfigurasi di server.</p>}</div>
      </section>
    </div>
  </>;
}
