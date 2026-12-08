import Link from "next/link";
import { CalendarDays, Search } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, listAgendas, statusLabels } from "@/agenda/data";
import { calendarMonth, formattedShortDate, formattedWeek } from "@/agenda/dates";
import { DetailRow, PageTitle } from "@/agenda/ui";
import { validPeriod, resultsList } from "@/follow-up/data";

export default async function SearchAgenda({ params, searchParams }: PageProps<"/unit/[slug]/cari-agenda">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await workspace(slug);
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const month = typeof query.bulan === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(query.bulan) ? query.bulan : "";
  const days = month ? calendarMonth(month).days.filter((day) => day !== null) : [];
  const period = validPeriod(query.mulai, query.sampai);
  const filter = { q, start: days[0] ?? period?.start, end: days.at(-1) ?? period?.end };
  const hasFilters = Boolean(q || month || period);
  const [agendas, results] = await Promise.all([
    hasFilters ? listAgendas(unit.id, filter) : [],
    q ? resultsList(unit.id, filter) : [],
  ]);
  const matches = new Map(agendas.map(({ agenda }) => [agenda.id, { agenda, hasResult: false }]));
  for (const { agenda } of results) if (!matches.has(agenda.id)) matches.set(agenda.id, { agenda, hasResult: true });
  const entries = [...matches.values()].sort((a, b) => b.agenda.eventDate.localeCompare(a.agenda.eventDate));
  const base = agendaPath(slug);

  return <>
    <PageTitle title="Pencarian agenda" subtitle="Cari berdasarkan judul, kesimpulan, keputusan, atau bulan." />
    <form className="form-stack" action={`/unit/${slug}/cari-agenda`}>
      <div className="search-query"><label>Kata kunci<input name="q" defaultValue={q} type="search" maxLength={120} /></label><button className="button primary"><Search size={16} />Cari</button></div>
      {period && <><input type="hidden" name="mulai" value={period.start} /><input type="hidden" name="sampai" value={period.end} /></>}
      <div className="list-tools"><label>Bulan<input name="bulan" className="search-month" type="month" defaultValue={month} /></label><span className="muted">{unit.name}</span></div>
    </form>
    {hasFilters ? <section className="panel detail-panel"><div className="section-heading"><h2>{entries.length} hasil</h2>
      <Link className="text-link" href={`/unit/${slug}/cari-agenda`}>Hapus filter</Link></div>
      {period && !month && <p className="muted">Periode {formattedWeek(period.start, period.end)}</p>}
      {!entries.length && <p className="muted">Tidak ada agenda yang cocok. Coba kata kunci atau bulan lain.</p>}
      {entries.map(({ agenda, hasResult }) => <DetailRow key={agenda.id} href={hasResult ? "/unit/" + slug + "/hasil/" + agenda.id : `${base}/${agenda.id}`} title={agenda.title} description={`${formattedShortDate(agenda.eventDate)} · Agenda ${statusLabels[agenda.status].toLowerCase()}`} icon={<CalendarDays size={17} />} />)}
    </section> : <div className="panel empty"><p>Masukkan kata kunci atau pilih bulan untuk mulai mencari.</p><Link className="button" href={base}>Buka jadwal agenda</Link></div>}
  </>;
}
