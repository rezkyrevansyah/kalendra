import { adminWorkspace } from "@/auth/server";
import { saveLocation } from "@/agenda/actions";
import { agendaPath } from "@/agenda/data";
import { CatalogForm } from "@/agenda/catalog-form";
import { PageTitle } from "@/agenda/ui";

export default async function NewLocation({ params }: PageProps<"/unit/[slug]/agenda/lokasi/baru">) {
  const { slug } = await params;
  await adminWorkspace(slug);
  return <><PageTitle title="Tambah lokasi" subtitle="Agenda" /><CatalogForm kind="lokasi" save={saveLocation.bind(null, slug)} cancelTo={`${agendaPath(slug)}/lokasi`} /></>;
}
