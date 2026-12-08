import { notFound } from "next/navigation";
import { adminWorkspace } from "@/auth/server";
import { agendaPath, getAgenda, getLocations, getParticipants } from "@/agenda/data";
import { saveActivity } from "@/agenda/actions";
import { listAttachments } from "@/agenda/attachments";
import { AgendaEditor } from "@/agenda/editor";
import { PageTitle } from "@/agenda/ui";

export default async function EditAgenda({ params }: PageProps<"/unit/[slug]/agenda/[id]/edit">) {
  const { slug, id } = await params;
  const { unit } = await adminWorkspace(slug);
  const entry = await getAgenda(unit.id, id);
  if (!entry || entry.agenda.status !== "terjadwal") notFound();
  const [venues, directory, attachments] = await Promise.all([getLocations(unit.id), getParticipants(unit.id), listAttachments(unit.id, id)]);
  const base = agendaPath(slug);
  return <><div className="editor-title"><PageTitle title="Edit agenda" subtitle={entry.agenda.title} /></div>
    <AgendaEditor save={saveActivity.bind(null, slug, { type: "agenda", id })} base={base} mode="edit" source={entry.agenda}
      date={entry.agenda.eventDate} venues={venues} directory={directory} templates={[]} cancelTo={`${base}/${id}`}
      attachmentOptions={{ slug, existing: attachments.map(({ id: attachmentId, name, size }) =>
        ({ id: attachmentId, name, size, href: `${base}/${id}/lampiran/${attachmentId}` })) }} /></>;
}
