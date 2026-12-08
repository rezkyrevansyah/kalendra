import { AgendaResults } from "@/follow-up/results-ui";

export default async function EditResult({ params }: PageProps<"/unit/[slug]/hasil/[id]/edit">) {
  return <AgendaResults {...await params} edit />;
}
