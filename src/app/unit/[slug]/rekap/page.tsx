import Link from "next/link";
import { CalendarDays, CircleCheck, Clock, NotebookPen } from "lucide-react";
import { workspace } from "@/auth/server";
import { PageTitle } from "@/agenda/ui";
import { statusLabels } from "@/agenda/data";
import { isoDate } from "@/agenda/dates";
import { readPeriod, validPeriod } from "@/follow-up/data";
import { periodReport } from "@/follow-up/report";

export default async function Report({ params, searchParams }: PageProps<"/unit/[slug]/rekap">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit, available } = await workspace(slug);
  const period = readPeriod(query.mulai, query.sampai);
  const start = typeof query.mulai === "string" && isoDate(query.mulai) ? query.mulai : period.start;
  const end = typeof query.sampai === "string" && isoDate(query.sampai) ? query.sampai : period.end;
  const invalid = (query.mulai !== undefined || query.sampai !== undefined) && !validPeriod(query.mulai, query.sampai);
  const data = await periodReport(unit.id, period);
  const base = "/unit/" + slug;
  const periodQuery = new URLSearchParams({ mulai: period.start, sampai: period.end });
  const metrics = [
    { label: "Total agenda", value: data.total, caption: data.groups.terjadwal + " terjadwal · " + data.groups.terlaksana + " terlaksana · " + data.groups.batal + " batal", icon: CalendarDays },
    { label: "Hasil tercatat", value: data.recorded + "/" + data.groups.terlaksana, caption: "Dari agenda terlaksana", icon: NotebookPen },
    { label: "Tugas selesai", value: data.completed + "/" + data.tasks, caption: "Terkait agenda periode ini", icon: CircleCheck },
    { label: "Lewat tenggat", value: data.overdue.length, caption: "Belum selesai", icon: Clock },
  ];
  return <>
    <PageTitle title="Rekap periode" subtitle="Lihat pelaksanaan kegiatan dan progres tugas." />
    <form className="filter-row" action={base + "/rekap"}>
      <label>Mulai<input name="mulai" type="date" required defaultValue={start} /></label>
      <label>Sampai<input name="sampai" type="date" required defaultValue={end} /></label>
      <button className="button">Tampilkan</button>
      <details className="dropdown"><summary className="button">{unit.name}</summary><div className="dropdown-panel">
        {available.map((entry) => <Link key={entry.id} aria-current={entry.id === unit.id ? "page" : undefined} href={"/unit/" + entry.slug + "/rekap?" + periodQuery}>{entry.name}</Link>)}
      </div></details>
    </form>
    {invalid && <p className="form-error" role="alert">Pilih tanggal akhir yang sama dengan atau sesudah tanggal mulai. Rekap minggu ini ditampilkan sementara.</p>}
    <div className="summary-metrics">{metrics.map(({ label, value, caption, icon: Icon }) =>
      <section key={label} className="panel summary-metric"><div className="section-heading"><h2>{label}</h2><Icon size={16} /></div><p>{value}</p><small>{caption}</small></section>)}</div>
    <div className="summary-body">
      <section className="panel detail-panel">
        <h2>Pelaksanaan kegiatan</h2>
        <ul className="recap-bars">
          {Object.entries(data.groups).map(([key, count]) => <li key={key}><span>{statusLabels[key as keyof typeof statusLabels]}</span>
            <meter min={0} max={Math.max(data.total, 1)} value={count} aria-label={statusLabels[key as keyof typeof statusLabels]} /><strong>{count}</strong></li>)}
        </ul>
        <Link className="button" href={base + "/cari-agenda?" + periodQuery}>Lihat daftar agenda</Link>
      </section>
      <section className="panel detail-panel form-stack">
        <h2>Hasil belum dicatat ({data.missing.length})</h2>
        {data.missing.slice(0, 5).map(({ agenda }) => <Link key={agenda.id} className="text-link" href={base + "/hasil/" + agenda.id}>{agenda.title}</Link>)}
        {data.missing.length > 0 && <Link className="button" href={base + "/hasil?" + periodQuery}>Lihat hasil belum dicatat</Link>}
        <h2>Tugas lewat tenggat ({data.overdue.length})</h2>
        {data.overdue.slice(0, 5).map(({ task }) => <Link key={task.id} className="text-link" href={base + "/tindak-lanjut/" + task.id}>{task.title}</Link>)}
        <Link className="button" href={base + "/tindak-lanjut?tampilan=lewat&" + periodQuery}>Lihat tugas lewat tenggat</Link>
      </section>
    </div>
  </>;
}
