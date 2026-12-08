import { getSharedAttachment } from "@/agenda/attachments";
import { attachmentReadUrl } from "@/agenda/attachment-storage";

export async function GET(request: Request, { params }: RouteContext<"/lampiran/[token]/berkas">) {
  const { token } = await params;
  const file = await getSharedAttachment(token);
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  if (!file) return new Response(null, { status: 404, headers });
  const location = await attachmentReadUrl(file, new URL(request.url).searchParams.has("unduh"));
  return new Response(null, { status: 302, headers: { ...headers, Location: location } });
}
