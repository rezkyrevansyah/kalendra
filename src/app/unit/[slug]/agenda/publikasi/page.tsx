import Link from "next/link";
import { adminWorkspace } from "@/auth/server";
import { agendaPath } from "@/agenda/data";
import { formattedWeek, week } from "@/agenda/dates";
import { AgendaTabs, TabbedPageHeader } from "@/agenda/ui";
import { publicationLabels, publicationRows } from "@/telegram/publication";
import { ScrollTable } from "@/ui/scroll-table";

export default async function Publications({ params }: PageProps<"/unit/[slug]/agenda/publikasi">) {
  const { slug } = await params;
  const { unit } = await adminWorkspace(slug);
  const base = agendaPath(slug);
  const rows = await publicationRows(unit.id);
  return <>
    <TabbedPageHeader title="Riwayat publikasi" subtitle="Kelola riwayat publikasi."
      tabs={<AgendaTabs base={base} active="Riwayat publikasi" showPublications />} />
    {rows.length ? <ScrollTable label="Tabel riwayat publikasi"><table><thead><tr><th>Periode</th><th>Grup</th><th>Waktu</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
      {rows.map(({ publication, group, attempt }) => {
        const period = week(publication.periodStart);
        const query = new URLSearchParams({ minggu: period.start, grup: publication.chatId, revisi: "1", ...(publication.state === "missing" ? { baru: "1" } : {}) });
        return <tr key={attempt.id}><th scope="row">{formattedWeek(period.start, period.end)}</th><td>{group}</td>
          <td>{attempt.attemptedAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "short", timeStyle: "short" })}</td>
          <td>{publicationLabels[attempt.state]}{attempt.detail && <div><small>{attempt.detail}</small></div>}</td>
          <td>{!["pending", "unknown"].includes(publication.state) && <Link className="text-link" href={base + "/preview-telegram?" + query}>
            {publication.state === "missing" ? "Kirim pesan baru" : attempt.state === "failed" ? "Coba lagi" : "Lihat pratinjau"}
          </Link>}</td></tr>;
      })}
    </tbody></table></ScrollTable> : <section className="panel empty"><h2>Belum ada publikasi</h2><Link className="button" href={base}>Buka agenda</Link></section>}
  </>;
}
