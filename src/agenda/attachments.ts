import "server-only";

import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { agendaAttachments, attachmentFiles } from "@/db/schema";
import { maxNewAttachments } from "./attachment-info";
import { removePendingUpload, removeStoredObject, storeAttachment } from "./attachment-storage";

const attachmentSelection = {
  id: agendaAttachments.id,
  name: attachmentFiles.name,
  size: attachmentFiles.size,
  contentType: attachmentFiles.contentType,
  objectKey: attachmentFiles.objectKey,
  shareToken: agendaAttachments.shareToken,
};

function attachmentQuery() {
  return db().select(attachmentSelection).from(agendaAttachments)
    .innerJoin(attachmentFiles, and(eq(attachmentFiles.id, agendaAttachments.fileId), eq(attachmentFiles.unitId, agendaAttachments.unitId)));
}

export function listAttachments(unitId: string, agendaId: string) {
  return attachmentQuery()
    .where(and(eq(agendaAttachments.unitId, unitId), eq(agendaAttachments.agendaId, agendaId)))
    .orderBy(attachmentFiles.name, agendaAttachments.id);
}

export async function getMemberAttachment(unitId: string, agendaId: string, attachmentId: string) {
  if (!z.uuid().safeParse(agendaId).success || !z.uuid().safeParse(attachmentId).success) return;
  const [file] = await attachmentQuery().where(and(
    eq(agendaAttachments.unitId, unitId), eq(agendaAttachments.agendaId, agendaId), eq(agendaAttachments.id, attachmentId),
  ));
  return file;
}

export async function getSharedAttachment(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return;
  const [file] = await attachmentQuery().where(eq(agendaAttachments.shareToken, token));
  return file?.objectKey ? { ...file, objectKey: file.objectKey } : undefined;
}

export async function prepareAgendaAttachments(unitId: string, userId: string, values: FormDataEntryValue[]) {
  const selected = z.array(z.uuid()).max(maxNewAttachments).safeParse(values);
  if (!selected.success) return { error: "Pilihan lampiran tidak valid." };
  const ids = [...new Set(selected.data)];
  if (!ids.length) return { ids };

  const files = await db().select().from(attachmentFiles).where(and(
    eq(attachmentFiles.unitId, unitId), eq(attachmentFiles.uploadedBy, userId), inArray(attachmentFiles.id, ids),
  ));
  if (files.length !== ids.length) return { error: "Lampiran tidak tersedia untuk akun ini." };

  for (const file of files) {
    if (file.objectKey) continue;
    const objectKey = `lampiran/${unitId}/${randomUUID()}`;
    try {
      if (!await storeAttachment(file, objectKey)) return { error: `Isi berkas “${file.name}” tidak sesuai format.` };
    } catch {
      const [current] = await db().select({ objectKey: attachmentFiles.objectKey }).from(attachmentFiles).where(eq(attachmentFiles.id, file.id));
      if (current?.objectKey) continue;
      return { error: `Berkas “${file.name}” belum dapat disimpan. Coba lagi.` };
    }
    const [stored] = await db().update(attachmentFiles).set({ objectKey })
      .where(and(eq(attachmentFiles.id, file.id), isNull(attachmentFiles.objectKey))).returning({ id: attachmentFiles.id });
    if (stored) await removePendingUpload(file).catch(() => undefined);
    else await removeStoredObject(objectKey).catch(() => undefined);
  }
  return { ids };
}
