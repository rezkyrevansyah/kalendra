import { adminWorkspace } from "@/auth/server";
import { notFound } from "next/navigation";
import { agendaPath, getAgenda, getLocations, getParticipants } from "@/agenda/data";
import { saveActivity } from "@/agenda/actions";
import { AgendaEditor } from "@/agenda/editor";
import { PageTitle } from "@/agenda/ui";

export default async function NewTemplate({ params, searchParams }: PageProps<"/unit/[slug]/agenda/template/baru">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const agendaId = typeof query.agenda === "string" ? query.agenda : undefined;
  const [venues, directory, entry] = await Promise.all([
    getLocations(unit.id), getParticipants(unit.id), agendaId ? getAgenda(unit.id, agendaId) : undefined,
  ]);
  if (agendaId && !entry) notFound();
  const base = agendaPath(slug);
  return <><PageTitle title="Buat template" subtitle="Agenda" />
    <AgendaEditor save={saveActivity.bind(null, slug, { type: "template" })} base={base} mode="template"
      source={entry?.agenda} venues={venues} directory={directory} templates={[]}
      cancelTo={entry ? `${base}/${entry.agenda.id}` : `${base}/template`} /></>;
}
