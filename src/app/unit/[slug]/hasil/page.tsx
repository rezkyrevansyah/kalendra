import Link from "next/link";
import { PageTitle } from "@/agenda/ui";
import { calendarMonth, formattedDate, formattedWeek, isoDate } from "@/agenda/dates";
import { workspace } from "@/auth/server";
import { resultsList, validPeriod } from "@/follow-up/data";
import { ScrollTable } from "@/ui/scroll-table";

export default async function Results({ params, searchParams }: PageProps<"/unit/[slug]/hasil">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await workspace(slug);
  const base = "/unit/" + slug + "/hasil";
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const month = typeof query.bulan === "string" && isoDate(query.bulan + "-01") ? query.bulan : "";
  const days = month ? calendarMonth(month).days.filter((day) => day !== null) : [];
  const period = validPeriod(query.mulai, query.sampai);
  const dateFilter = period ? { mulai: period.start, sampai: period.end } : undefined;
  const filters = new URLSearchParams({ ...(month ? { bulan: month } : {}), ...dateFilter });
  const all = query.tampilan === "semua" || Boolean(q);
  const entries = await resultsList(unit.id, { start: days[0] ?? period?.start, end: days.at(-1) ?? period?.end, q });
  const missing = entries.filter(({ result }) => !result);
  const canEdit = unit.role === "admin" || unit.role === "notulis";
  return <>
    <PageTitle title="Hasil kegiatan" subtitle="Telusuri kesimpulan dan keputusan rapat." />
    <nav className="tabs" aria-label="Daftar hasil">
      <Link aria-current={all ? undefined : "page"} href={base + (filters.size ? "?" + filters : "")}>Hasil belum dicatat ({missing.length})</Link>
      <Link aria-current={all ? "page" : undefined} href={base + "?tampilan=semua" + (filters.size ? "&" + filters : "")}>Semua hasil</Link>
    </nav>
    <form className="filter-row" action={base}>
      <label>Bulan<input name="bulan" type="month" defaultValue={month} /></label>
      <label>Unit<input readOnly value={unit.name} /></label>
      <label>Kata kunci<input type="search" name="q" maxLength={120} defaultValue={q} placeholder="Cari judul atau keputusan" /></label>
      {period && <><input type="hidden" name="mulai" value={period.start} /><input type="hidden" name="sampai" value={period.end} /></>}
      {all && <input type="hidden" name="tampilan" value="semua" />}<button className="button">Tampilkan</button>
      {(q || filters.size > 0) && <Link className="button" href={base + (all ? "?tampilan=semua" : "")}>Hapus filter</Link>}
    </form>
    {period && !month && <p className="muted">Periode {formattedWeek(period.start, period.end)}</p>}
    <ScrollTable label="Tabel hasil kegiatan"><table><thead><tr><th>Agenda</th><th>Tanggal</th><th>Hasil</th><th>Aksi</th></tr></thead><tbody>
      {(all ? entries : missing).map(({ agenda, result }) => <tr key={agenda.id}><th scope="row"><Link href={base + "/" + agenda.id}>{agenda.title}</Link></th>
        <td>{formattedDate(agenda.eventDate, true)}</td><td><span className={"status " + (result ? "status-aktif" : "status-pending")}>{result ? "Tercatat" : "Belum dicatat"}</span></td>
        <td><Link className="text-link" href={base + "/" + agenda.id + (!result && canEdit ? "/edit" : "")}>{!result && canEdit ? "Catat hasil" : "Lihat hasil"}</Link></td>
      </tr>)}
      {!(all ? entries : missing).length && <tr><td colSpan={4}>Tidak ada hasil untuk filter ini.</td></tr>}
    </tbody></table></ScrollTable>
  </>;
}
