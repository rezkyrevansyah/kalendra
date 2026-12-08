import Link from "next/link";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Eye, MapPin, Pencil, Plus, Send, Video } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, listAgendas, statusLabels, type AgendaStatus } from "@/agenda/data";
import { formattedDate, formattedShortDate, formattedTime, formattedWeek, shiftDate, today, week } from "@/agenda/dates";
import { AgendaTabs, Status, TabbedPageHeader } from "@/agenda/ui";
import { DeleteAgendaButton } from "@/agenda/delete-agenda-button";
import { StatusSelect } from "@/agenda/status-select";
import { activityLocation } from "@/agenda/validation";
import { Pagination } from "@/ui/pagination";

export const metadata = { title: "Agenda" };
const pageSize = 6;

export default async function AgendaList({ params, searchParams }: PageProps<"/unit/[slug]/agenda">) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const { unit } = await workspace(slug);
  const base = agendaPath(slug);
  const { start, end } = week(typeof search.minggu === "string" ? search.minggu : "");
  const status = typeof search.status === "string" && Object.hasOwn(statusLabels, search.status) ? search.status as AgendaStatus : undefined;
  const groupedView = search.tampilan === "hari";
  const all = await listAgendas(unit.id, { start, end, q: "", status });
  const lastPage = Math.max(1, Math.ceil(all.length / pageSize));
  const requestedPage = typeof search.halaman === "string" && /^\d+$/.test(search.halaman) ? Number(search.halaman) : 1;
  const page = Math.min(lastPage, Math.max(1, requestedPage));
  const entries = all.slice((page - 1) * pageSize, page * pageSize);
  const grouped = Object.groupBy(entries, ({ agenda }) => agenda.eventDate);
  function url(changes: Record<string, string> = {}) {
    const query = new URLSearchParams({ minggu: start, ...(status ? { status } : {}), ...(groupedView ? { tampilan: "hari" } : {}), ...changes });
    return `${base}?${query}`;
  }
  const currentDay = today();
  const createDate = currentDay >= start && currentDay <= end ? currentDay : start;
  const isAdmin = unit.role === "admin";
  const canComplete = isAdmin || unit.role === "notulis";
  const create = isAdmin && <Link className="button primary" href={`${base}/baru?tanggal=${createDate}`}><Plus size={16} />Buat agenda</Link>;
  const saved = typeof search.disimpan === "string" ? Number(search.disimpan) : 0;

  return <>
    <TabbedPageHeader title="Agenda" subtitle={formattedWeek(start, end)} actions={create}
      tabs={<AgendaTabs base={base} active="Jadwal" showPublications={unit.role === "admin"} />} />
    <div className="list-tools">
      <details key={start} className="dropdown"><summary className="button"><CalendarDays size={16} />{formattedWeek(start, end)}</summary>
        <div className="dropdown-panel week-panel">
          <div className="week-controls"><Link className="icon-button" href={url({ minggu: shiftDate(start, -7) })} aria-label="Minggu sebelumnya"><ChevronLeft size={16} /></Link>
            <Link className="icon-button" href={url({ minggu: shiftDate(start, 7) })} aria-label="Minggu berikutnya"><ChevronRight size={16} /></Link></div>
          <form action={base}><label>Pilih minggu<input type="date" name="minggu" defaultValue={start} required /></label>
            {status && <input type="hidden" name="status" value={status} />}
            {groupedView && <input type="hidden" name="tampilan" value="hari" />}<button className="button primary">Tampilkan</button></form>
        </div>
      </details>
      <details key={status ?? "all"} className="dropdown"><summary className="button"><ChevronDown size={16} /><span className="desktop-label">{status ? statusLabels[status] : "Semua status"}</span><span className="mobile-label">Filter</span></summary>
        <div className="dropdown-panel"><Link href={url({ status: "" })}>Semua status</Link>
          {Object.entries(statusLabels).map(([key, label]) => <Link key={key} href={url({ status: key })} aria-current={key === status ? "true" : undefined}>{label}</Link>)}
        </div>
      </details>
      <details key={String(groupedView)} className="dropdown desktop-label"><summary className="button"><ChevronDown size={16} />{groupedView ? "Kelompok per hari" : "Tampilan daftar"}</summary>
        <div className="dropdown-panel"><Link href={url({ tampilan: "" })}>Tampilan daftar</Link><Link href={url({ tampilan: "hari" })}>Kelompok per hari</Link></div>
      </details>
      {isAdmin && <Link className="button primary publication-link" href={base + "/kirim-telegram"}><Send size={16} />Kirim ke Grup Telegram</Link>}
    </div>
    {search.dihapus === "1" && <p className="notice" role="status">Agenda dihapus.</p>}
    {Number.isInteger(saved) && saved >= 2 && saved <= 30 && <p className="notice" role="status">{saved} agenda berhasil disimpan. Gunakan pilihan minggu untuk melihat tanggal lainnya.</p>}
    {entries.length ? <>
      {!groupedView && <div className="table-wrap desktop-list"><table className="agenda-table"><thead><tr><th>Kegiatan</th><th>Tanggal</th><th>Waktu (WIB)</th><th>Lokasi</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>{entries.map(({ agenda, location }) => <tr key={agenda.id}>
          <th scope="row"><Link href={`${base}/${agenda.id}`}>{agenda.title}</Link></th><td>{formattedShortDate(agenda.eventDate)}</td>
          <td>{formattedTime(agenda.startTime, agenda.endTime, false)}</td><td>{location?.name ?? activityLocation(agenda.meetingUrl)}</td>
          <td>{agenda.status === "terjadwal" && canComplete ? <StatusSelect slug={slug} id={agenda.id} title={agenda.title} canCancel={isAdmin} /> : <Status value={agenda.status} />}</td>
          <td><div className="row-actions"><Link className="button" href={`${base}/${agenda.id}`}><Eye size={14} />Detail</Link>
            {isAdmin && <><Link className="button" href={`${base}/${agenda.id}/edit`}><Pencil size={14} />Ubah</Link>
              <DeleteAgendaButton compact slug={slug} id={agenda.id} title={agenda.title} /></>}</div></td>
        </tr>)}</tbody></table></div>}
      <div className={`mobile-list panel${groupedView ? " show-grouped" : ""}`}>{Object.entries(grouped).map(([day, rows]) => <section className="mobile-day" key={day}>
        <h2>{formattedDate(day)}</h2>{rows?.map(({ agenda, location }) => <div className="mobile-item" key={agenda.id}>
          <Link className="mobile-row" href={`${base}/${agenda.id}`}>
            <span className="detail-icon">{location ? <MapPin size={17} /> : <Video size={17} />}</span>
            <span><strong>{agenda.title}</strong><small>{formattedShortDate(day)} · {agenda.startTime ? `${agenda.startTime.slice(0, 5).replace(":", ".")} WIB` : "Seharian"} · {location?.name ?? activityLocation(agenda.meetingUrl)}</small></span>
            <ChevronRight size={16} />
          </Link>
          {isAdmin && <Link className="icon-button" href={`${base}/${agenda.id}/edit`} aria-label={`Ubah ${agenda.title}`}><Pencil size={16} /></Link>}
        </div>)}</section>)}</div>
      <Pagination page={page} lastPage={lastPage} total={all.length} pageSize={pageSize} noun="agenda" href={(target) => url({ halaman: String(target) })} />
    </> : <section className="panel empty"><CalendarDays size={26} /><h2>Belum ada agenda {status ? "dengan status ini" : "minggu ini"}</h2>
      <p>{status ? "Coba filter status lain." : "Agenda baru akan muncul di daftar ini."}</p></section>}
  </>;
}
