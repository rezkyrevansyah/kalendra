import { AgendaResults } from "@/follow-up/results-ui";

export default async function ResultPage({ params }: PageProps<"/unit/[slug]/hasil/[id]">) {
  return <AgendaResults {...await params} />;
}
