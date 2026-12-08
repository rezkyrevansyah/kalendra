"use server";

import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { adminWorkspace, workspace } from "@/auth/server";
import { db } from "@/db/client";
import { agendaAttachments, agendas, locations, participants, templates } from "@/db/schema";
import { prepareAgendaAttachments } from "./attachments";
import { agendaPath, getLocations, getParticipants } from "./data";
import { formattedDate } from "./dates";
import { httpsUrl, readActivity, readAgendaBatch, readDates, type Activity } from "./validation";

export type FormState = { error: string } | null;

async function activityOptionsError(unitId: string, activities: Activity[]) {
  const [directory, availableLocations] = await Promise.all([getParticipants(unitId), getLocations(unitId)]);
  const locationIds = new Set(availableLocations.map(({ id }) => id));
  const participantIds = new Set(directory.map(({ id }) => id));
  if (activities.some(({ locationId }) => locationId && !locationIds.has(locationId))) return "Lokasi tidak tersedia di unit ini.";
  if (activities.some((activity) => activity.participantIds.some((id) => !participantIds.has(id)))) return "Peserta tidak tersedia di unit ini.";
}

export async function saveActivity(slug: string, target: { type: "agenda"; id?: string } | { type: "template"; id?: string }, _state: FormState, form: FormData): Promise<FormState> {
  const { unit, user } = await adminWorkspace(slug);
  const base = agendaPath(slug);
  if (target.type === "agenda" && !target.id && form.has("agendaRow")) {
    const batch = readAgendaBatch(form);
    if ("error" in batch) return { error: batch.error ?? "Agenda belum bisa disimpan." };
    const invalid = await activityOptionsError(unit.id, batch.entries.map(({ activity }) => activity));
    if (invalid) return { error: invalid };

    const uploads = await Promise.all(batch.entries.map(({ files }) => prepareAgendaAttachments(unit.id, user.id, files)));
    const entries = batch.entries.map(({ activity, eventDate }) => ({ ...activity, unitId: unit.id, id: randomUUID(), eventDate }));
    const links = [];
    for (const [index, upload] of uploads.entries()) {
      const entry = entries[index];
      if ("error" in upload) return { error: `${formattedDate(entry.eventDate, true)} · ${entry.title}. ${upload.error}` };
      links.push(...upload.ids.map((fileId) => ({ agendaId: entry.id, unitId: unit.id, fileId })));
    }
    return createAgendas(base, entries, links);
  }
  const parsed = readActivity(form);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const values = { ...parsed.data, unitId: unit.id };
  const invalid = await activityOptionsError(unit.id, [values]);
  if (invalid) return { error: invalid };

  if (target.type === "template") {
    const name = z.string().trim().min(1, "Nama template wajib diisi.").max(160).safeParse(form.get("templateName"));
    if (!name.success) return { error: name.error.issues[0].message };
    if (target.id) {
      if (!z.uuid().safeParse(target.id).success) notFound();
      const [updated] = await db().update(templates).set({ ...values, name: name.data })
        .where(and(eq(templates.id, target.id), eq(templates.unitId, unit.id))).returning({ id: templates.id });
      if (!updated) notFound();
      redirect(`${base}/template/${updated.id}`);
    }
    await db().insert(templates).values({ ...values, name: name.data });
    redirect(`${base}/template`);
  }

  const dates = readDates(form, Boolean(target.id));
  if (!dates.success) return { error: dates.error.issues[0].message };
  const [eventDate] = dates.data;
  if (target.id && !z.uuid().safeParse(target.id).success) notFound();
  const files = form.getAll("attachmentFileId");
  if (dates.data.length > 1 && files.length) return { error: "Muat ulang editor untuk memilih lampiran pada tiap agenda." };
  const attachments = await prepareAgendaAttachments(unit.id, user.id, files);
  if ("error" in attachments) return { error: attachments.error ?? "Lampiran tidak dapat disimpan." };
  const database = db();

  if (target.id) {
    const editable = and(eq(agendas.id, target.id), eq(agendas.unitId, unit.id));
    const update = database.update(agendas).set({ ...values, eventDate, updatedAt: new Date() })
      .where(editable)
      .returning({ id: agendas.id });
    const fileIds = attachments.ids;
    const [updated] = fileIds.length ? (await database.batch([
      update,
      database.insert(agendaAttachments).select(sql`
        select gen_random_uuid(), ${agendas.unitId}, ${agendas.id}, upload.file_id, null::text
        from ${agendas}
        cross join (values ${sql.join(fileIds.map((id) => sql`(${id}::uuid)`), sql`, `)}) as upload(file_id)
        where ${editable}
      `).onConflictDoNothing(),
    ]))[0] : await update;
    if (!updated) notFound();
    redirect(`${base}/${updated.id}`);
  }

  const entries = dates.data.map((day) => ({ ...values, id: randomUUID(), eventDate: day }));
  const links = attachments.ids.map((fileId) => ({ agendaId: entries[0].id, unitId: unit.id, fileId }));
  return createAgendas(base, entries, links);
}

async function createAgendas(base: string, entries: (typeof agendas.$inferInsert)[], links: (typeof agendaAttachments.$inferInsert)[]): Promise<never> {
  const database = db();
  const create = database.insert(agendas).values(entries).returning({ id: agendas.id });
  const created = links.length ? (await database.batch([create, database.insert(agendaAttachments).values(links)]))[0] : await create;
  const eventDate = entries.map((entry) => entry.eventDate).sort()[0];
  return redirect(created.length === 1 ? `${base}/${created[0].id}` : `${base}?minggu=${eventDate}&disimpan=${created.length}`);
}

async function updateStatus(slug: string, id: string, value: unknown) {
  const { unit } = await workspace(slug);
  const status = z.enum(["batal", "terlaksana"]).safeParse(value);
  if (!status.success || !z.uuid().safeParse(id).success) notFound();
  if (unit.role !== "admin" && !(unit.role === "notulis" && status.data === "terlaksana")) notFound();
  const [updated] = await db().update(agendas).set({ status: status.data, updatedAt: new Date() })
    .where(and(eq(agendas.id, id), eq(agendas.unitId, unit.id), eq(agendas.status, "terjadwal")))
    .returning({ id: agendas.id });
  if (!updated) notFound();
  return updated.id;
}

// Dari halaman detail: setelah berubah, pengguna tetap di detail agenda.
export async function changeStatus(slug: string, id: string, form: FormData) {
  redirect(`${agendaPath(slug)}/${await updateStatus(slug, id, form.get("status"))}`);
}

// Dari daftar agenda: daftar dimuat ulang di tempat dengan filter dan halaman yang sama.
export async function setAgendaStatus(slug: string, id: string, status: "terlaksana" | "batal") {
  await updateStatus(slug, id, status);
  revalidatePath(agendaPath(slug));
}

async function removeAgenda(slug: string, id: string) {
  const { unit } = await adminWorkspace(slug);
  if (!z.uuid().safeParse(id).success) notFound();
  // Hasil, tindak lanjut, dan tautan lampiran ikut terhapus lewat cascade. Issue di Jira tidak disentuh.
  const [removed] = await db().delete(agendas).where(and(eq(agendas.id, id), eq(agendas.unitId, unit.id))).returning({ id: agendas.id });
  if (!removed) notFound();
}

// Dari detail agenda: kembali ke daftar dengan pemberitahuan.
export async function deleteAgenda(slug: string, id: string) {
  await removeAgenda(slug, id);
  redirect(`${agendaPath(slug)}?dihapus=1`);
}

// Dari daftar agenda: daftar dimuat ulang di tempat dengan filter dan halaman yang sama.
export async function deleteAgendaInList(slug: string, id: string) {
  await removeAgenda(slug, id);
  revalidatePath(agendaPath(slug));
}

async function removeTemplate(slug: string, id: string) {
  const { unit } = await adminWorkspace(slug);
  if (!z.uuid().safeParse(id).success) notFound();
  const [removed] = await db().delete(templates).where(and(eq(templates.id, id), eq(templates.unitId, unit.id))).returning({ id: templates.id });
  if (!removed) notFound();
}

// Dari detail template: kembali ke daftar dengan pemberitahuan.
export async function deleteTemplate(slug: string, id: string) {
  await removeTemplate(slug, id);
  redirect(`${agendaPath(slug)}/template?dihapus=1`);
}

// Dari daftar template: daftar dimuat ulang di tempat dengan filter dan halaman yang sama.
export async function deleteTemplateInList(slug: string, id: string) {
  await removeTemplate(slug, id);
  revalidatePath(`${agendaPath(slug)}/template`);
}

export async function saveLocation(slug: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const parsed = z.object({ name: z.string().trim().min(1).max(120), address: z.string().trim().min(1).max(250), mapsUrl: httpsUrl.max(1500).nullable() })
    .safeParse({ name: form.get("name"), address: form.get("address"), mapsUrl: form.get("mapsUrl") || null });
  if (!parsed.success) return { error: "Isi nama, alamat, dan link Maps HTTPS jika tersedia." };
  const [created] = await db().insert(locations).values({ ...parsed.data, unitId: unit.id }).onConflictDoNothing().returning({ id: locations.id });
  if (!created) return { error: "Nama lokasi ini sudah ada." };
  redirect(`${agendaPath(slug)}/lokasi?tambah=1`);
}

export async function saveParticipant(slug: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const parsed = z.object({ name: z.string().trim().min(1).max(120), kind: z.enum(["individu", "grup"]) })
    .safeParse({ name: form.get("name"), kind: form.get("kind") });
  if (!parsed.success) return { error: "Isi nama dan jenis peserta yang valid." };
  const [created] = await db().insert(participants).values({ ...parsed.data, unitId: unit.id }).onConflictDoNothing().returning({ id: participants.id });
  if (!created) return { error: "Peserta ini sudah ada." };
  redirect(`/unit/${slug}/pengaturan?tambah=peserta`);
}
