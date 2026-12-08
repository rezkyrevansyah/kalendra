"use server";

import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getAgenda } from "@/agenda/data";
import type { FormState } from "@/agenda/actions";
import { notesWorkspace } from "@/auth/server";
import { db } from "@/db/client";
import { agendaFollowUps, agendaResults } from "@/db/schema";

const detailPath = (slug: string, agendaId: string) => "/unit/" + slug + "/agenda/" + agendaId;

async function completedAgenda(slug: string, agendaId: string) {
  const context = await notesWorkspace(slug);
  if (!z.uuid().safeParse(agendaId).success) notFound();
  const entry = await getAgenda(context.unit.id, agendaId);
  if (!entry) notFound();
  return { ...context, completed: entry.agenda.status === "terlaksana" };
}

export async function saveResult(slug: string, agendaId: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit, user, completed } = await completedAgenda(slug, agendaId);
  const value = z.object({ conclusion: z.string().trim().min(1).max(10_000), decisions: z.string().trim().max(10_000) })
    .safeParse({ conclusion: form.get("conclusion"), decisions: form.get("decisions") });
  if (!value.success) return { error: "Isi kesimpulan dan batasi setiap catatan hingga 10.000 karakter." };
  if (!completed) return { error: "Tandai agenda terlaksana sebelum mencatat hasilnya." };
  const { conclusion, decisions } = value.data;
  await db().insert(agendaResults).values({ agendaId, unitId: unit.id, conclusion, decisions, updatedBy: user.id })
    .onConflictDoUpdate({ target: agendaResults.agendaId, set: { conclusion, decisions, updatedBy: user.id, updatedAt: new Date() } });
  redirect(detailPath(slug, agendaId) + "?hasil=tersimpan");
}

export async function addNote(slug: string, agendaId: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit, user, completed } = await completedAgenda(slug, agendaId);
  const value = z.object({ title: z.string().trim().min(1).max(200), body: z.string().trim().max(4000) })
    .safeParse({ title: form.get("title"), body: form.get("body") });
  if (!value.success) return { error: "Isi catatan tindak lanjut. Maksimal 200 karakter untuk judul dan 4.000 untuk keterangan." };
  if (!completed) return { error: "Tindak lanjut dicatat setelah agenda terlaksana." };
  await db().insert(agendaFollowUps).values({ unitId: unit.id, agendaId, kind: "note", createdBy: user.id, ...value.data });
  redirect(detailPath(slug, agendaId) + "?tindaklanjut=catatan");
}

// Hanya catatan yang dapat dihapus. Issue Jira tetap tercatat sebagai riwayat.
export async function deleteNote(slug: string, agendaId: string, id: string) {
  const { unit } = await completedAgenda(slug, agendaId);
  if (z.uuid().safeParse(id).success) {
    await db().delete(agendaFollowUps).where(and(eq(agendaFollowUps.id, id), eq(agendaFollowUps.unitId, unit.id), eq(agendaFollowUps.kind, "note")));
  }
  redirect(detailPath(slug, agendaId));
}
