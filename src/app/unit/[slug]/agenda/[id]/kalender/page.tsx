import { notFound } from "next/navigation";
import { CalendarForm } from "@/agenda/calendar-form";
import { agendaPath, getAgenda } from "@/agenda/data";
import { PageTitle } from "@/agenda/ui";
import { workspace } from "@/auth/server";

export default async function AddToCalendar({ params }: PageProps<"/unit/[slug]/agenda/[id]/kalender">) {
  const { slug, id } = await params;
  const { unit } = await workspace(slug);
  const entry = await getAgenda(unit.id, id);
  if (!entry || entry.agenda.status === "batal") notFound();
  const { agenda, location } = entry;
  const place = location ? [location.name, agenda.room, location.address, agenda.meetingUrl].filter(Boolean).join(" · ") : agenda.meetingUrl;

  return <>
    <PageTitle title="Tambah ke kalender" subtitle="Agenda" />
    <CalendarForm title={agenda.title} date={agenda.eventDate} start={agenda.startTime?.slice(0, 5) ?? ""}
      end={agenda.endTime?.slice(0, 5) ?? ""} location={place ?? undefined} back={`${agendaPath(slug)}/${id}`} />
  </>;
}
