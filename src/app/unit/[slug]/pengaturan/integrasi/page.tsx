import Link from "next/link";
import { Cloud, Plus, Send } from "lucide-react";
import { adminWorkspace } from "@/auth/server";
import { DetailRow, TabbedPageHeader } from "@/agenda/ui";
import { refreshGroupNames } from "@/telegram/actions";
import { listTelegramGroups } from "@/telegram/publication";
import { ActionForm } from "@/ui/action-form";
import { db } from "@/db/client";
import { jiraConnections } from "@/db/schema";
import { eq } from "drizzle-orm";
import { JiraDestinationPicker } from "@/jira/destination-picker";
import { jiraDestination } from "@/jira/destination";
import { SettingsTabs } from "../tabs";

export default async function Integrations({ params, searchParams }: PageProps<"/unit/[slug]/pengaturan/integrasi">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const base = "/unit/" + slug + "/pengaturan";
  const [groups, [jira], destination] = await Promise.all([listTelegramGroups(unit.id),
    db().select({ unitId: jiraConnections.unitId }).from(jiraConnections).where(eq(jiraConnections.unitId, unit.id)),
    jiraDestination(unit.id)]);
  return <>
    <TabbedPageHeader title="Integrasi" subtitle="Kelola koneksi untuk unit aktif."
      tabs={<SettingsTabs base={base} active="integrasi" admin />} />
    {query.telegram === "diperbarui" && <p className="notice" role="status">Nama grup Telegram sudah diperbarui.</p>}
    {query.telegram === "terbaru" && <p className="notice" role="status">Nama grup Telegram sudah sesuai dengan yang ada di Telegram.</p>}
    {query.jira === "tersimpan" && <p className="notice" role="status">Tujuan issue Jira disimpan.</p>}
    {query.jira === "gagal" && <p className="error" role="alert">Koneksi Jira belum berhasil. Coba lagi dari halaman ini.</p>}
    <div className="integration-grid">
      <section className="panel detail-panel form-stack"><h2>Telegram</h2>
        <div><span className={"status " + (groups.length ? "status-aktif" : "status-terjadwal")}>{groups.length ? "Terhubung" : "Belum terhubung"}</span></div>
        {groups.map((group) => <DetailRow key={group.chatId} title={group.title} description="Grup publikasi" icon={<Send size={16} />} />)}
        <div className="integration-actions"><Link className="button" href={base + "/integrasi/telegram"}><Plus size={16} />Hubungkan grup</Link>
          {groups.length > 0 && <ActionForm secondary className="inline-form" label="Segarkan nama grup" action={refreshGroupNames.bind(null, slug)} />}</div>
      </section>
      <section className="panel detail-panel form-stack"><h2>Jira Cloud</h2>
        <div><span className={"status " + (jira ? "status-aktif" : "status-terjadwal")}>{jira ? "Terhubung" : "Belum terhubung"}</span></div>
        <p className="muted">Hubungkan akun Atlassian yang memiliki akses ke board DDIT.</p>
        {jira && <p className="muted">{destination ? "Issue tindak lanjut dibuat di project " + destination.projectKey + "." : "Tujuan issue belum dipilih. Pilih di bawah agar issue bisa dibuat dari detail agenda."}</p>}
        <div>{process.env.JIRA_CLIENT_ID && process.env.JIRA_CLIENT_SECRET
          ? <Link prefetch={false} className="button primary" href={"/api/jira/connect?unit=" + encodeURIComponent(slug)}><Cloud size={16} />{jira ? "Hubungkan ulang Jira" : "Hubungkan Jira"}</Link>
          : <p className="muted">OAuth Jira belum dikonfigurasi di server.</p>}</div>
        {jira && <><h3>Tujuan issue tindak lanjut</h3>
          <JiraDestinationPicker slug={slug} unitId={unit.id} path={base + "/integrasi"} query={query} /></>}
      </section>
    </div>
  </>;
}
