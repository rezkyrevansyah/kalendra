import { TaskEditor } from "@/follow-up/task-ui";

export default async function NewTask({ params, searchParams }: PageProps<"/unit/[slug]/tindak-lanjut/baru">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return <TaskEditor slug={slug} agendaId={typeof query.agenda === "string" ? query.agenda : undefined} />;
}
