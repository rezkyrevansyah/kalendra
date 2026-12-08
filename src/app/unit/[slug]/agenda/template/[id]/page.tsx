import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, Clock, MapPin, Pencil, Users, Video, Shapes } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, getLocations, getParticipants, getTemplate } from "@/agenda/data";
import { duration } from "@/agenda/dates";
import { DeleteTemplateButton } from "@/agenda/delete-template-button";
import { DetailRow, PageTitle } from "@/agenda/ui";
import { activityLocation, mapsLink } from "@/agenda/validation";

const kinds = { daring: "Daring", luring: "Luring", hibrida: "Hibrida" };
const time = (value: string | null) => value?.slice(0, 5).replace(":", ".");

export default async function TemplateDetail({ params }: PageProps<"/unit/[slug]/agenda/template/[id]">) {
  const { slug, id } = await params;
  const { unit } = await workspace(slug);
  const entry = await getTemplate(unit.id, id);
  if (!entry) notFound();
  const [locations, participants] = await Promise.all([getLocations(unit.id), getParticipants(unit.id)]);
  const base = agendaPath(slug);
  const isAdmin = unit.role === "admin";
  const name = entry.name ?? entry.title;
  const location = locations.find(({ id: locationId }) => locationId === entry.locationId);
  const venueUrl = location && mapsLink(location.name, location.address, location.mapsUrl);
  const people = participants.filter(({ id: participantId }) => entry.participantIds.includes(participantId)).map(({ name: person }) => person);
  const schedule = entry.startTime ? `${time(entry.startTime)}${entry.endTime ? `–${time(entry.endTime)}` : ""} WIB` : "Seharian";
  return <>
    <PageTitle title={name} subtitle={<>Template agenda · {kinds[entry.kind]}</>}
      actions={isAdmin && <div className="title-actions">
        <Link className="button primary" href={`${base}/baru?template=${entry.id}`}><CalendarPlus size={16} />Pakai template</Link>
        <Link className="button" href={`${base}/template/${entry.id}/edit`}><Pencil size={16} />Ubah</Link></div>} />
    <div className="editor-layout">
      <section className="panel detail-panel"><h2 className="detail-information-title">Isi template</h2>
        <DetailRow title="Judul agenda" description={entry.title} icon={<Shapes size={17} />} />
        <DetailRow title={schedule} description={`Durasi ${duration(entry.startTime, entry.endTime)}`} icon={<Clock size={17} />} />
        {entry.meetingUrl && <DetailRow title={activityLocation(entry.meetingUrl)} description={entry.meetingUrl.replace(/^https:\/\//, "")} icon={<Video size={17} />} href={entry.meetingUrl} external />}
        {location && <DetailRow title={entry.room ? `${location.name} · ${entry.room}` : location.name} description={location.address} icon={<MapPin size={17} />} href={venueUrl || undefined} external />}
        {!entry.meetingUrl && !location && <DetailRow title="Lokasi" description="Belum dipilih" icon={<MapPin size={17} />} />}
        <DetailRow title={people.join(", ") || "Peserta"} description={people.length ? unit.name : "Belum ada peserta"} icon={<Users size={17} />} />
      </section>
      <aside className="panel detail-panel side-actions"><h2>Tindakan</h2>
        <Link className="button" href={`${base}/template`}>Kembali ke daftar</Link>
        {isAdmin && <div className="side-group"><h3>Hapus</h3><DeleteTemplateButton slug={slug} id={entry.id} name={name} /></div>}
      </aside>
    </div>
  </>;
}
