import { TaskEditor } from "@/follow-up/task-ui";

export default async function EditTask({ params }: PageProps<"/unit/[slug]/tindak-lanjut/[id]/edit">) {
  const { slug, id } = await params;
  return <TaskEditor slug={slug} taskId={id} />;
}
