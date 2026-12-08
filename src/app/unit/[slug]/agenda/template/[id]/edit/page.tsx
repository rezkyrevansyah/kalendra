import { notFound } from "next/navigation";
import { adminWorkspace } from "@/auth/server";
import { agendaPath, getLocations, getParticipants, getTemplate } from "@/agenda/data";
import { saveActivity } from "@/agenda/actions";
import { AgendaEditor } from "@/agenda/editor";
import { PageTitle } from "@/agenda/ui";

export default async function EditTemplate({ params }: PageProps<"/unit/[slug]/agenda/template/[id]/edit">) {
  const { slug, id } = await params;
  const { unit } = await adminWorkspace(slug);
  const entry = await getTemplate(unit.id, id);
  if (!entry) notFound();
  const [venues, directory] = await Promise.all([getLocations(unit.id), getParticipants(unit.id)]);
  const base = agendaPath(slug);
  return <><PageTitle title="Ubah template" subtitle={entry.name ?? entry.title} />
    <AgendaEditor save={saveActivity.bind(null, slug, { type: "template", id })} base={base} mode="template"
      source={entry} venues={venues} directory={directory} templates={[]} cancelTo={`${base}/template/${id}`} /></>;
}
