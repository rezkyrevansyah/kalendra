import Link from "next/link";
import { CalendarDays, CircleCheck, Clock, NotebookPen, Plus, Video } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, listAgendas } from "@/agenda/data";
import { formattedDate, formattedShortDate, formattedTime, formattedWeek, today, week } from "@/agenda/dates";
import { DetailRow, PageTitle } from "@/agenda/ui";
import { activityLocation } from "@/agenda/validation";
import { listTasks, resultsList } from "@/follow-up/data";

export default async function Overview({ params }: PageProps<"/unit/[slug]/ringkasan">) {
  const { slug } = await params;
  const { unit } = await workspace(slug);
  const base = agendaPath(slug);
  const day = today();
  const period = week(day);
  const [entries, missing, overdue] = await Promise.all([
    listAgendas(unit.id, { ...period, q: "" }),
    resultsList(unit.id, { ...period, missing: true }),
    listTasks(unit.id, { overdue: true }),
  ]);
  const next = entries.find(({ agenda }) => agenda.status === "terjadwal" && agenda.eventDate >= day);
  const completed = entries.filter(({ agenda }) => agenda.status === "terlaksana").length;
  const metrics = [
    { label: "Agenda minggu ini", value: entries.length, caption: formattedWeek(period.start, period.end), icon: CalendarDays },
    { label: "Terlaksana", value: completed, caption: `Dari ${entries.length} agenda`, icon: CircleCheck },
    { label: "Hasil belum dicatat", value: missing.length, caption: "Dari agenda minggu ini", icon: NotebookPen },
    { label: "Tugas lewat tenggat", value: overdue.length, caption: "Tugas yang belum selesai", icon: Clock },
  ];

  return <>
    <PageTitle title="Ringkasan" subtitle={formattedDate(day, true)} actions={unit.role === "admin" && <Link className="button primary" href={`${base}/baru`}><Plus size={16} />Buat agenda</Link>} />
    <section className="summary-hero"><div><span>Agenda berikutnya minggu ini</span><h2>{next?.agenda.title ?? "Belum ada agenda tersisa"}</h2>
      {next && <p>{next.agenda.eventDate === day ? "Hari ini" : formattedShortDate(next.agenda.eventDate)} · {formattedTime(next.agenda.startTime, next.agenda.endTime)} · {next.location?.name ?? activityLocation(next.agenda.meetingUrl)}</p>}</div>
      <Link className="button" href={next ? `${base}/${next.agenda.id}` : base}><CalendarDays size={16} />Lihat agenda</Link>
    </section>
    <div className="summary-metrics">{metrics.map(({ label, value, caption, icon: Icon }) => <section key={label} className="panel summary-metric"><div className="section-heading"><h2>{label}</h2><Icon size={17} /></div><p>{value}</p><small>{caption}</small></section>)}</div>
    <div className="summary-body"><section className="panel detail-panel"><div className="section-heading"><h2>Jadwal pekan ini</h2><Link className="text-link" href={base}>Lihat semua →</Link></div>
      {entries.slice(0, 4).map(({ agenda, location }) => <DetailRow key={agenda.id} title={agenda.title} description={`${formattedShortDate(agenda.eventDate)} · ${formattedTime(agenda.startTime, agenda.endTime)} · ${location?.name ?? activityLocation(agenda.meetingUrl)}`} icon={<Video size={17} />} href={`${base}/${agenda.id}`} />)}
      {!entries.length && <p className="muted">Belum ada agenda minggu ini.</p>}
    </section><section className="panel detail-panel" id="perlu-perhatian" aria-labelledby="judul-perhatian" tabIndex={-1}><h2 id="judul-perhatian">Perlu perhatian</h2>
      <DetailRow title="Hasil belum dicatat" description={missing.length + " agenda minggu ini"} icon={<NotebookPen size={17} />} href={`/unit/${slug}/hasil?mulai=${period.start}&sampai=${period.end}`} />
      <DetailRow title="Tugas lewat tenggat" description={overdue.length + " tugas perlu ditinjau"} icon={<Clock size={17} />} href={"/unit/" + slug + "/tindak-lanjut?tampilan=lewat"} />
    </section></div>
  </>;
}
