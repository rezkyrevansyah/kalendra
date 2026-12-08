import { adminWorkspace } from "@/auth/server";
import { saveParticipant } from "@/agenda/actions";
import { CatalogForm } from "@/agenda/catalog-form";
import { PageTitle } from "@/agenda/ui";

export default async function NewParticipant({ params, searchParams }: PageProps<"/unit/[slug]/pengaturan/peserta/baru">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  await adminWorkspace(slug);
  const group = query.jenis === "grup";
  return <><PageTitle title={group ? "Buat grup peserta" : "Tambah peserta"} subtitle="Pengaturan / Anggota dan grup" />
    <CatalogForm kind="peserta" group={group} save={saveParticipant.bind(null, slug)} cancelTo={`/unit/${slug}/pengaturan`} /></>;
}
