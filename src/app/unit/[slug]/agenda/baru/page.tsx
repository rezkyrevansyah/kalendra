import { adminWorkspace } from "@/auth/server";
import { notFound } from "next/navigation";
import { agendaPath, getAgenda, getLocations, getParticipants, getTemplates } from "@/agenda/data";
import { saveActivity } from "@/agenda/actions";
import { AgendaEditor } from "@/agenda/editor";
import { isoDate, today } from "@/agenda/dates";
import { PageTitle } from "@/agenda/ui";

export default async function NewAgenda({ params, searchParams }: PageProps<"/unit/[slug]/agenda/baru">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const copyId = typeof query.salin === "string" ? query.salin : undefined;
  const [venues, directory, templates, copied] = await Promise.all([
    getLocations(unit.id), getParticipants(unit.id), getTemplates(unit.id),
    copyId ? getAgenda(unit.id, copyId) : undefined,
  ]);
  if (copyId && !copied) notFound();
  const date = typeof query.tanggal === "string" && isoDate(query.tanggal) ? query.tanggal : today();
  const base = agendaPath(slug);
  return <><div className="editor-title"><PageTitle title="Buat agenda" subtitle={copied ? `Salinan dari ${copied.agenda.title}. Pilih tanggal yang baru.` : "Pilih tanggal dan isi detail kegiatan."} /></div>
    <AgendaEditor save={saveActivity.bind(null, slug, { type: "agenda" })} base={base} mode="create" date={date}
      source={copied?.agenda ?? templates.find(({ id }) => id === query.template)} venues={venues} directory={directory} templates={templates}
      cancelTo={copied ? `${base}/${copied.agenda.id}` : `${base}?minggu=${date}`}
      attachmentOptions={{ slug, existing: [] }} /></>;
}
