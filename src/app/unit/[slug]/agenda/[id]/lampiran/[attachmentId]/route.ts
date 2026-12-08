import { workspace } from "@/auth/server";
import { getMemberAttachment } from "@/agenda/attachments";
import { attachmentReadUrl } from "@/agenda/attachment-storage";

export async function GET(request: Request, { params }: RouteContext<"/unit/[slug]/agenda/[id]/lampiran/[attachmentId]">) {
  const { slug, id, attachmentId } = await params;
  const { unit } = await workspace(slug);
  const file = await getMemberAttachment(unit.id, id, attachmentId);
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  if (!file?.objectKey) return new Response(null, { status: 404, headers });
  const location = await attachmentReadUrl({ ...file, objectKey: file.objectKey }, new URL(request.url).searchParams.has("unduh"));
  return new Response(null, { status: 302, headers: { ...headers, Location: location } });
}
