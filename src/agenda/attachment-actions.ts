"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { adminWorkspace } from "@/auth/server";
import { db } from "@/db/client";
import { agendaAttachments, attachmentFiles } from "@/db/schema";
import { agendaPath } from "./data";
import { attachmentFormat, maxAttachmentSize } from "./attachment-info";
import { attachmentUploadUrl } from "./attachment-storage";

const uploadRequest = z.object({
  name: z.string().trim().min(1).max(180).regex(/^[^\u0000-\u001f\u007f/\\]+$/u),
  size: z.number().int().min(5).max(maxAttachmentSize),
});

export async function requestAttachmentUpload(slug: string, input: { name: string; size: number }) {
  const { unit, user } = await adminWorkspace(slug);
  const parsed = uploadRequest.safeParse(input);
  const contentType = parsed.success ? attachmentFormat(parsed.data.name)?.[1] : undefined;
  if (!parsed.success || !contentType) return { error: "Pilih PDF, DOCX, atau XLSX dengan ukuran maksimal 20 MB." };

  const file = { ...parsed.data, id: randomUUID(), unitId: unit.id, uploadedBy: user.id, contentType };
  let uploadUrl: string;
  try {
    uploadUrl = await attachmentUploadUrl(file);
  } catch {
    return { error: "Penyimpanan lampiran belum tersedia." };
  }
  await db().insert(attachmentFiles).values(file);
  return { uploadUrl, id: file.id, name: file.name, size: file.size, contentType };
}

export async function setAttachmentShare(slug: string, agendaId: string, attachmentId: string, active: boolean) {
  const { unit } = await adminWorkspace(slug);
  if (!z.uuid().safeParse(agendaId).success || !z.uuid().safeParse(attachmentId).success) notFound();
  const [updated] = await db().update(agendaAttachments).set({ shareToken: active ? randomBytes(32).toString("hex") : null })
    .where(and(eq(agendaAttachments.unitId, unit.id), eq(agendaAttachments.agendaId, agendaId), eq(agendaAttachments.id, attachmentId),
      active ? isNull(agendaAttachments.shareToken) : undefined)).returning({ id: agendaAttachments.id });
  if (!updated && !active) notFound();
  revalidatePath(`${agendaPath(slug)}/${agendaId}`);
}
