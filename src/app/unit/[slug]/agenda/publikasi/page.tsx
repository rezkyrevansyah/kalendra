import Link from "next/link";
import { adminWorkspace } from "@/auth/server";
import { agendaPath } from "@/agenda/data";
import { formattedWeek } from "@/agenda/dates";
import { AgendaTabs, TabbedPageHeader } from "@/agenda/ui";
import { publicationLabels, publicationRows } from "@/telegram/publication";
import { selectionQuery } from "@/telegram/selection";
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
        const query = selectionQuery({ start: publication.periodStart, end: publication.periodEnd, dates: publication.dates });
        query.set("grup", publication.chatId);
        return <tr key={attempt.id}><th scope="row">{formattedWeek(publication.periodStart, publication.periodEnd)}
          {publication.dates.length > 0 && <div><small>{publication.dates.length} tanggal terpilih</small></div>}</th><td>{group}</td>
          <td>{attempt.attemptedAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "short", timeStyle: "short" })}</td>
          <td>{publicationLabels[attempt.state]}{attempt.detail && <div><small>{attempt.detail}</small></div>}</td>
          <td>{publication.state !== "pending" && <Link className="text-link" href={base + "/kirim-telegram?" + query}>
            {publication.state === "failed" ? "Coba lagi" : "Kirim lagi"}
          </Link>}</td></tr>;
      })}
    </tbody></table></ScrollTable> : <section className="panel empty"><h2>Belum ada publikasi</h2><Link className="button" href={base}>Buka agenda</Link></section>}
  </>;
}
