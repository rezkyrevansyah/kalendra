import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, Check, Copy, FileText, Link2, MapPin, Pencil, Send, Users, Video } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, getAgenda, getParticipants } from "@/agenda/data";
import { changeStatus } from "@/agenda/actions";
import { formattedDate, formattedTime } from "@/agenda/dates";
import { activityLocation, mapsLink } from "@/agenda/validation";
import { DetailRow, PageTitle, Status } from "@/agenda/ui";
import { listAttachments } from "@/agenda/attachments";
import { attachmentDescription } from "@/agenda/attachment-info";
import { db } from "@/db/client";
import { telegramPublications } from "@/db/schema";
import { DeleteAgendaButton } from "@/agenda/delete-agenda-button";
import { selectionQuery } from "@/telegram/selection";
import { getResult, listFollowUps } from "@/follow-up/data";
import { FollowUpSection } from "@/follow-up/follow-up-section";
import { ResultSection } from "@/follow-up/result-section";
import { jiraDestination } from "@/jira/destination";
import { JiraIssueDialog } from "@/jira/issue-dialog";
import { and, desc, eq, sql } from "drizzle-orm";

export default async function AgendaDetail({ params, searchParams }: PageProps<"/unit/[slug]/agenda/[id]">) {
  const [{ slug, id }, query] = await Promise.all([params, searchParams]);
  const { unit } = await workspace(slug);
  const entry = await getAgenda(unit.id, id);
  if (!entry) notFound();
  const { agenda, location } = entry;
  const [directory, attachments] = await Promise.all([
    agenda.participantIds.length ? getParticipants(unit.id) : [],
    listAttachments(unit.id, id),
  ]);
  const names = directory.filter(({ id }) => agenda.participantIds.includes(id)).map(({ name }) => name);
  const base = agendaPath(slug);
  const isAdmin = unit.role === "admin";
  const canEdit = isAdmin;
  const canComplete = (isAdmin || unit.role === "notulis") && agenda.status === "terjadwal";
  const completed = agenda.status === "terlaksana";
  const canWriteNotes = isAdmin || unit.role === "notulis";
  const [result, followUps, jiraTarget] = completed
    ? await Promise.all([getResult(unit.id, id), listFollowUps(unit.id, id), isAdmin ? jiraDestination(unit.id) : undefined])
    : [undefined, [], undefined];
  const publications = isAdmin ? await db().select().from(telegramPublications).where(and(
    eq(telegramPublications.unitId, unit.id), sql`${id}::uuid = any(${telegramPublications.agendaIds})`,
  )).orderBy(desc(telegramPublications.updatedAt)) : [];
  const last = publications[0];
  // Kirim hanya tanggal agenda ini. Grup dari pengiriman terakhir terpilih lebih dulu.
  const publishQuery = selectionQuery({ start: agenda.eventDate, end: agenda.eventDate, dates: [agenda.eventDate] });
  if (last) publishQuery.set("grup", last.chatId);
  const calendarPath = `${base}/${id}/kalender`;
  const venueUrl = location && mapsLink(location.name, location.address, location.mapsUrl);
  const attachmentRows = attachments.map(({ id: fileId, name, size, shareToken }) =>
    <DetailRow key={fileId} title={name} description={attachmentDescription(name, size)} icon={<FileText size={17} />}
      href={`${base}/${id}/lampiran/${fileId}`} external badge={shareToken && <span className="status status-aktif">Dibagikan</span>} />);

  return <>
    <div className="detail-header"><div className="mobile-status"><Status value={agenda.status} /></div>
      <PageTitle title={agenda.title} subtitle={<><span className="desktop-label">{formattedDate(agenda.eventDate, true)}</span><span className="mobile-label">{formattedDate(agenda.eventDate)}</span> · {formattedTime(agenda.startTime, agenda.endTime)}</>}
        actions={(canEdit || (completed && isAdmin)) && <div className="title-actions">
          {completed && isAdmin && <JiraIssueDialog slug={slug} agendaId={id} ready={!!jiraTarget} agendaListHref={base} integrationHref={`/unit/${slug}/pengaturan/integrasi`} />}
          {canEdit && <Link className="button primary" href={`${base}/${id}/edit`}><Pencil size={16} />Edit agenda</Link>}</div>} /></div>
    {query.hasil === "tersimpan" && <p className="notice" role="status">Hasil kegiatan disimpan.</p>}
    {query.tindaklanjut === "catatan" && <p className="notice" role="status">Catatan tindak lanjut ditambahkan.</p>}
    <div className="editor-layout">
      <div className="detail-side">
        <section className="panel detail-panel"><h2 className="detail-information-title">Informasi agenda</h2>
          {agenda.meetingUrl && <DetailRow title={activityLocation(agenda.meetingUrl)} description={agenda.meetingUrl.replace(/^https:\/\//, "")} icon={<Video size={17} />} href={agenda.meetingUrl} external />}
          {location && venueUrl && <><DetailRow title={agenda.room ? `${location.name} · ${agenda.room}` : location.name} description={location.address} icon={<MapPin size={17} />} href={venueUrl} external />
            <div className="mobile-status"><a className="button" href={venueUrl} target="_blank" rel="noreferrer"><MapPin size={16} />Buka di Google Maps</a></div></>}
          <DetailRow title={names.join(", ") || "Peserta"} description={names.length ? unit.name : "Belum ada peserta"} icon={<Users size={17} />} />
          {!!attachmentRows.length && <div className="desktop-label">{attachmentRows}</div>}
          {agenda.status !== "batal" && <div className="desktop-label"><Link className="button" href={calendarPath}><CalendarPlus size={16} />Tambah ke Google Calendar</Link></div>}
        </section>
        {agenda.status !== "batal" && <div className="mobile-status"><Link className="button primary" href={calendarPath}><CalendarPlus size={16} />Tambah ke Google Calendar</Link></div>}
        <section className="panel detail-panel mobile-status"><h2>Lampiran</h2>{attachmentRows.length ? attachmentRows : <p className="muted">Belum ada lampiran.</p>}</section>
        {completed && <ResultSection slug={slug} agendaId={id} result={result} canWrite={canWriteNotes} />}
        {completed && <FollowUpSection slug={slug} agendaId={id} items={followUps} canWrite={canWriteNotes} isAdmin={isAdmin} />}
        {agenda.status === "terjadwal" && <section className="panel detail-panel form-stack"><h2>Hasil dan tindak lanjut</h2>
          <p className="muted">Hasil kegiatan, catatan tindak lanjut, dan pembuatan issue Jira baru tersedia setelah status agenda <strong>Terlaksana</strong>. Tandai terlaksana lebih dulu, lalu bagian ini terbuka di halaman ini.</p>
          {canComplete ? <form action={changeStatus.bind(null, slug, id)}>
            <button className="button primary" name="status" value="terlaksana"><Check size={16} />Tandai terlaksana</button></form>
            : <p className="muted">Minta admin atau notulis untuk menandai agenda ini terlaksana.</p>}
        </section>}
        {agenda.status === "batal" && <section className="panel detail-panel"><h2>Hasil dan tindak lanjut</h2>
          <p className="muted">Agenda ini dibatalkan, jadi hasil dan tindak lanjut tidak dicatat.</p></section>}
      </div>
      <aside className="detail-side" data-actions={canComplete || isAdmin}>
        <section className="panel form-stack status-controls" aria-label="Status agenda"><Status value={agenda.status} />
          {canComplete && <form className="action-row" action={changeStatus.bind(null, slug, id)}>
            <button className="button primary" name="status" value="terlaksana"><Check size={16} />Tandai terlaksana</button>
            {isAdmin && <details className="cancel-confirm"><summary className="button danger">Batalkan agenda</summary>
              <p className="muted">Konfirmasi pembatalan agenda pada tanggal ini.</p><button className="button danger" name="status" value="batal">Konfirmasi pembatalan</button>
            </details>}
          </form>}
        </section>
        {isAdmin && <section className="panel form-stack editor-aside side-actions"><h2>Tindakan</h2>
          <div className="side-group"><h3>Telegram <small className="muted">{last ? "Pernah dipublikasikan" : "Belum dipublikasikan"}</small></h3>
            <div className="action-row">
              <Link className="button" href={base + "/kirim-telegram?" + publishQuery}><Send size={16} />{last ? "Kirim lagi" : "Kirim ke grup"}</Link>
              <Link className="button" href={`${base}/${id}/lampiran`}><Link2 size={16} />Link lampiran</Link></div></div>
          <div className="side-group"><h3>Pakai ulang</h3>
            <div className="action-row">
              <Link className="button" href={`${base}/baru?salin=${id}`}><Copy size={16} />Salin agenda</Link>
              <Link className="button" href={`${base}/template/baru?agenda=${id}`}>Jadikan template</Link></div></div>
          <div className="side-group"><h3>Hapus</h3><div className="action-row"><DeleteAgendaButton slug={slug} id={id} title={agenda.title} /></div></div>
        </section>}
      </aside>
    </div>
  </>;
}
