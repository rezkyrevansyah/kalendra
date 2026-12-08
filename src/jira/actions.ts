"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getAgenda } from "@/agenda/data";
import type { FormState } from "@/agenda/actions";
import { adminWorkspace } from "@/auth/server";
import { db } from "@/db/client";
import { agendaFollowUps, jiraConnections } from "@/db/schema";
import { appOrigin } from "@/ui/app-origin";
import { cloudId, jira, jiraAssignees, jiraBoards, JiraError, jiraIssueTypes, jiraProjects, jiraSites, type JiraIssue } from "./client";
import { jiraDestination } from "./destination";
import { jiraAccess } from "./oauth";

const destination = z.object({
  cloud: cloudId, board: z.coerce.number().int().positive().max(2_147_483_647),
  project: z.string().regex(/^[A-Z][A-Z0-9_]{1,31}$/), issueType: z.string().regex(/^\d{1,16}$/),
});
const issueInput = z.object({
  title: z.string().trim().min(1).max(200), description: z.string().trim().max(4000), assignee: z.string().trim().min(1).max(150),
});
const issueKey = /^[A-Z][A-Z0-9_]*-\d+$/;

export type IssueState = { error: string } | { created: { key: string; url: string } } | null;
export type AssigneeState = { error: string } | { assignees: { accountId: string; displayName: string }[] };

export async function saveJiraDestination(slug: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const input = destination.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Pilih site, board, project, dan jenis issue." };
  const access = await jiraAccess(unit.id).catch(() => undefined);
  if (!access) return { error: "Hubungkan akun Jira Cloud terlebih dahulu." };
  const { cloud, board, project, issueType } = input.data;
  try {
    if (!(await jiraSites(access)).some((site) => site.id === cloud)) return { error: "Site Jira ini tidak tersedia untuk akun yang terhubung." };
    const [boards, projects, types] = await Promise.all([
      jiraBoards(access, cloud), jiraProjects(access, cloud, board), jiraIssueTypes(access, cloud, project),
    ]);
    if (!boards.some((entry) => entry.id === board) || !projects.some((entry) => entry.key === project) || !types.some((entry) => entry.id === issueType))
      return { error: "Pilihan Jira tidak cocok satu sama lain. Muat ulang pilihan lalu coba lagi." };
  } catch {
    return { error: "Pilihan Jira tidak bisa diverifikasi. Periksa koneksi dan izin board." };
  }
  await db().update(jiraConnections).set({ cloudId: cloud, boardId: board, projectKey: project, issueTypeId: issueType, updatedAt: new Date() })
    .where(eq(jiraConnections.unitId, unit.id));
  redirect("/unit/" + slug + "/pengaturan/integrasi?jira=tersimpan");
}

// Dipanggil tombol Muat di samping dropdown assignee untuk menyegarkan anggota Jira.
export async function loadJiraAssignees(slug: string): Promise<AssigneeState> {
  const { unit } = await adminWorkspace(slug);
  const target = await jiraDestination(unit.id);
  if (!target) return { error: "Tujuan Jira belum diatur di Pengaturan Integrasi." };
  const access = await jiraAccess(unit.id).catch(() => undefined);
  if (!access) return { error: "Akun Jira belum terhubung atau perlu diotorisasi ulang." };
  try {
    const people = await jiraAssignees(access, target.cloudId, target.projectKey);
    return { assignees: people.filter((entry) => entry.active).map(({ accountId, displayName }) => ({ accountId, displayName })) };
  } catch {
    return { error: "Anggota Jira belum bisa dimuat. Coba lagi." };
  }
}

// Issue baru biasanya sudah masuk backlog board. Jika belum, pindahkan. Jira perlu beberapa detik mengindeks issue baru,
// jadi pemindahan dicoba ulang dengan jeda singkat sebelum dianggap gagal.
async function placeInBacklog(access: string, target: { cloudId: string; boardId: number }, key: string) {
  const backlog = "/rest/agile/1.0/board/" + target.boardId + "/backlog?" + new URLSearchParams({ jql: "key = " + key, fields: "key", maxResults: "1" });
  const included = () => jira<{ issues: JiraIssue[] }>(access, target.cloudId, backlog).then((data) => data.issues.some((issue) => issue.key === key), () => false);
  for (let attempt = 0; attempt < 4; attempt++) {
    if (await included()) return true;
    await jira(access, target.cloudId, "/rest/agile/1.0/backlog/" + target.boardId + "/issue", { issues: [key] }).catch(() => undefined);
    if (await included()) return true;
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
  return false;
}

const unconfirmed = "Hasil pembuatan belum terkonfirmasi. Tekan Periksa hasil sebelum membuat ulang.";

export async function createFollowUpIssue(slug: string, agendaId: string, _state: IssueState, form: FormData): Promise<IssueState> {
  const { unit, user } = await adminWorkspace(slug);
  const entry = await getAgenda(unit.id, agendaId);
  if (!entry) notFound();
  if (entry.agenda.status !== "terlaksana") return { error: "Tindak lanjut dicatat setelah agenda terlaksana." };
  const input = issueInput.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Isi judul issue dan pilih assignee." };
  const target = await jiraDestination(unit.id);
  if (!target) return { error: "Tujuan Jira belum diatur di Pengaturan Integrasi." };
  const access = await jiraAccess(unit.id).catch(() => undefined);
  if (!access) return { error: "Akun Jira belum terhubung atau perlu diotorisasi ulang." };

  let site;
  let assignee;
  try {
    site = (await jiraSites(access)).find((candidate) => candidate.id === target.cloudId);
    assignee = (await jiraAssignees(access, target.cloudId, target.projectKey, { accountId: input.data.assignee }))
      .find((person) => person.active && person.accountId === input.data.assignee);
  } catch {
    return { error: "Assignee tidak bisa diverifikasi. Tekan Muat lalu coba lagi." };
  }
  if (!site) return { error: "Site Jira tujuan tidak tersedia untuk akun yang terhubung." };
  if (!assignee) return { error: "Assignee tidak tersedia di project ini. Tekan Muat untuk menyegarkan daftar." };

  const database = db();
  const [row] = await database.insert(agendaFollowUps).values({
    unitId: unit.id, agendaId, kind: "jira", title: input.data.title, body: input.data.description,
    assigneeName: assignee.displayName, state: "creating", createdBy: user.id,
  }).returning();
  const href = appOrigin() + "/unit/" + slug + "/agenda/" + agendaId;
  let created: JiraIssue;
  try {
    created = await jira<JiraIssue>(access, target.cloudId, "/rest/api/3/issue", { fields: {
      summary: row.title, project: { key: target.projectKey }, issuetype: { id: target.issueTypeId },
      assignee: { accountId: assignee.accountId }, labels: ["kalendra-tl-" + row.id],
      description: { version: 1, type: "doc", content: [
        ...row.body.split("\n").filter(Boolean).map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })),
        { type: "paragraph", content: [{ type: "text", text: "Agenda asal · " + entry.agenda.title, marks: [{ type: "link", attrs: { href } }] }] },
      ] },
    } });
  } catch (error) {
    if (error instanceof JiraError && error.status < 500 && error.status !== 408) {
      await database.delete(agendaFollowUps).where(eq(agendaFollowUps.id, row.id));
      return { error: "Jira menolak pembuatan issue. Periksa izin atau field wajib project." };
    }
    await database.update(agendaFollowUps).set({ state: "unknown", detail: unconfirmed, updatedAt: new Date() }).where(eq(agendaFollowUps.id, row.id));
    revalidatePath("/unit/" + slug + "/agenda/" + agendaId);
    return { error: unconfirmed };
  }
  if (!created?.key || !issueKey.test(created.key)) {
    await database.update(agendaFollowUps).set({ state: "unknown", detail: unconfirmed, updatedAt: new Date() }).where(eq(agendaFollowUps.id, row.id));
    return { error: unconfirmed };
  }
  const placed = await placeInBacklog(access, target, created.key);
  const url = new URL("/browse/" + created.key, site.url).href;
  await database.update(agendaFollowUps).set({
    state: "done", issueKey: created.key, issueUrl: url,
    detail: placed ? null : "Issue sudah dibuat, tetapi belum masuk backlog board. Periksa di Jira.", updatedAt: new Date(),
  }).where(eq(agendaFollowUps.id, row.id));
  revalidatePath("/unit/" + slug + "/agenda/" + agendaId);
  return { created: { key: created.key, url } };
}

// Untuk issue berstatus "unknown": cari issue berlabel unik. Jika ada, tautkan. Jika tidak, hapus catatannya agar bisa dibuat ulang.
export async function reconcileFollowUp(slug: string, id: string, _state: FormState): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  if (!z.uuid().safeParse(id).success) notFound();
  const [row] = await db().select().from(agendaFollowUps).where(and(eq(agendaFollowUps.id, id), eq(agendaFollowUps.unitId, unit.id), eq(agendaFollowUps.state, "unknown")));
  if (!row) notFound();
  const target = await jiraDestination(unit.id);
  const access = await jiraAccess(unit.id).catch(() => undefined);
  if (!target || !access) return { error: "Akun Jira belum terhubung atau tujuan belum diatur." };
  let found: JiraIssue | undefined;
  let site;
  try {
    site = (await jiraSites(access)).find((candidate) => candidate.id === target.cloudId);
    const result = await jira<{ issues: JiraIssue[] }>(access, target.cloudId, "/rest/api/3/search/jql", {
      jql: 'project = "' + target.projectKey + '" AND labels = "kalendra-tl-' + id + '"', fields: ["key"], maxResults: 2,
    });
    if (result.issues.length === 1) [found] = result.issues;
  } catch {
    return { error: "Jira belum dapat memeriksa hasil pembuatan. Coba lagi sebentar lagi." };
  }
  if (found && site && issueKey.test(found.key)) {
    await db().update(agendaFollowUps).set({ state: "done", issueKey: found.key, issueUrl: new URL("/browse/" + found.key, site.url).href, detail: null, updatedAt: new Date() })
      .where(eq(agendaFollowUps.id, id));
  } else {
    await db().delete(agendaFollowUps).where(eq(agendaFollowUps.id, id));
  }
  redirect("/unit/" + slug + "/agenda/" + row.agendaId);
}
