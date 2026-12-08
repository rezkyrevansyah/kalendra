import { redirect } from "next/navigation";

export default async function Participants({ params }: PageProps<"/unit/[slug]/agenda/peserta">) {
  const { slug } = await params;
  redirect(`/unit/${slug}/pengaturan`);
}
