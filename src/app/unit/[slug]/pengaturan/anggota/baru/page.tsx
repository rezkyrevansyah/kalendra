import { PageTitle } from "@/agenda/ui";
import { MemberForm } from "@/auth/member-form";
import { adminWorkspace } from "@/auth/server";

export default async function NewMember({ params }: PageProps<"/unit/[slug]/pengaturan/anggota/baru">) {
  const { slug } = await params;
  await adminWorkspace(slug);
  return <><PageTitle title="Tambah anggota" subtitle="Pengaturan / Anggota dan grup" /><MemberForm unit={slug} /></>;
}
