"use server";

import { and, eq, or, lt } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/agenda/actions";
import { adminWorkspace } from "@/auth/server";
import { db } from "@/db/client";
import { jiraIssues } from "@/db/schema";
import { taskDetail } from "@/follow-up/data";
import { appOrigin } from "@/ui/app-origin";
import { cloudId, jira, jiraAssignees, jiraBoards, JiraError, jiraIssueTypes, jiraProjects, jiraSites, type JiraIssue } from "./client";
import { jiraAccess } from "./oauth";

const selection = z.object({
  cloud: cloudId, board: z.coerce.number().int().positive().max(2_147_483_647), project: z.string().regex(/^[A-Z][A-Z0-9_]{1,31}$/),
  issueType: z.string().regex(/^\d{1,16}$/), assignee: z.string().trim().min(1).max(150),
});

const issueKey = /^[A-Z][A-Z0-9_]*-\d+$/;
const stateForError = (error: unknown) => error instanceof JiraError && error.status < 500 && error.status !== 408 ? "failed" : "unknown";

async function moveIssue(id: string, issue: typeof jiraIssues.$inferSelect, access: string): Promise<FormState> {
  if (!issue.issueKey || !issueKey.test(issue.issueKey)) return { error: "Nomor issue belum tercatat." };
  const database = db();
  const where = eq(jiraIssues.taskId, id);
  const [moving] = await database.update(jiraIssues).set({ state: "moving", updatedAt: new Date() })
    .where(and(where, eq(jiraIssues.issueKey, issue.issueKey), or(
      eq(jiraIssues.state, "backlog_failed"),
      and(eq(jiraIssues.state, "moving"), lt(jiraIssues.updatedAt, new Date(Date.now() - 30_000))),
    ))).returning();
  if (!moving) return issue.state === "done" ? null : { error: "Penempatan issue sedang diproses." };
  const backlog = "/rest/agile/1.0/board/" + issue.boardId + "/backlog";
  const includesIssue = async () => {
    const query = new URLSearchParams({ jql: "key = " + issue.issueKey, fields: "key", maxResults: "1" });
    const data = await jira<{ issues: JiraIssue[] }>(access, issue.cloudId, backlog + "?" + query);
    return data.issues.some(({ key }) => key === issue.issueKey);
  };
  try {
    if (!await includesIssue()) {
      await jira(access, issue.cloudId, "/rest/agile/1.0/backlog/" + issue.boardId + "/issue", { issues: [issue.issueKey] });
      if (!await includesIssue()) throw new Error("Issue belum tampil di backlog.");
    }
  } catch {
    const detail = "Issue sudah dibuat. Penempatan belum terkonfirmasi. Periksa filter board, status awal, atau izin sprint, lalu coba lagi.";
    await database.update(jiraIssues).set({ state: "backlog_failed", detail, updatedAt: new Date() }).where(where);
    return { error: detail };
  }
  await database.update(jiraIssues).set({ state: "done", detail: null, updatedAt: new Date() }).where(where);
  return null;
}

export async function createJiraIssue(slug: string, id: string, _state: FormState, form: FormData): Promise<FormState> {
  const { unit } = await adminWorkspace(slug);
  const row = await taskDetail(unit.id, id);
  if (!row) notFound();
  const database = db();
  const where = eq(jiraIssues.taskId, id);
  const self = "/unit/" + slug + "/tindak-lanjut/" + id + "/jira";
  const previous = row.jira;
  if (previous?.state === "done") redirect(self);
  const access = await jiraAccess(unit.id).catch(() => undefined);
  if (!access) return { error: "Hubungkan akun Jira Cloud di pengaturan integrasi terlebih dahulu." };
  if (previous?.issueKey) {
    const state = await moveIssue(id, previous, access);
    if (state) return state;
    redirect(self);
  }

  const input = selection.safeParse(Object.fromEntries(form));
  const reconcile = previous && ["unknown", "creating"].includes(previous.state);
  if (reconcile && previous.state === "creating" && Date.now() - +previous.updatedAt < 30_000)
    return { error: "Pembuatan issue masih diproses." };
  if (!reconcile && !input.success) return { error: "Pilih site, board, project, jenis issue, dan assignee." };

  const cloud = reconcile ? previous.cloudId : input.data!.cloud;
  const board = reconcile ? previous.boardId : input.data!.board;
  const project = reconcile ? previous.projectKey : input.data!.project;
  const label = "kalendra-task-" + id;
  let site;
  try {
    site = (await jiraSites(access)).find((entry) => entry.id === cloud);
    if (!site) return { error: "Site Jira ini tidak tersedia untuk akun yang terhubung." };
    if (!reconcile && input.success) {
      const [boards, projects, types, assignees] = await Promise.all([
        jiraBoards(access, cloud), jiraProjects(access, cloud, board), jiraIssueTypes(access, cloud, project),
        jiraAssignees(access, cloud, project, { accountId: input.data.assignee }),
      ]);
      if (!boards.some((entry) => entry.id === board) || !projects.some((entry) => entry.key === project)
        || !types.some((entry) => entry.id === input.data.issueType)
        || !assignees.some((entry) => entry.active && entry.accountId === input.data.assignee))
        return { error: "Tujuan Jira atau assignee tidak tersedia dengan pilihan ini." };
    }
  } catch {
    return { error: "Pilihan Jira tidak bisa diverifikasi. Periksa koneksi dan izin board." };
  }

  let created: JiraIssue | undefined;
  if (reconcile) {
    try {
      const found = await jira<{ issues: JiraIssue[] }>(access, cloud, "/rest/api/3/search/jql", {
        jql: 'project = "' + project + '" AND labels = "' + label + '"', fields: ["key"], maxResults: 2,
      });
      if (found.issues.length === 1) [created] = found.issues;
    } catch {
      return { error: "Jira belum dapat memeriksa hasil pembuatan sebelumnya." };
    }
    if (!created) return { error: "Hasil pembuatan belum terkonfirmasi. Periksa project Jira sebelum mencoba memeriksa lagi." };
  } else if (input.success) {
    const [claimed] = await database.insert(jiraIssues).values({ taskId: id, cloudId: cloud, boardId: board, projectKey: project, state: "creating" })
      .onConflictDoUpdate({ target: jiraIssues.taskId, set: { cloudId: cloud, boardId: board, projectKey: project, state: "creating", updatedAt: new Date(), detail: null },
        setWhere: eq(jiraIssues.state, "failed") }).returning();
    if (!claimed) return { error: "Permintaan sebelumnya sedang diproses. Muat ulang halaman ini." };
    const title = row.task.title;
    const href = appOrigin() + "/unit/" + slug + "/agenda/" + row.agenda.id;
    try {
      created = await jira<JiraIssue>(access, cloud, "/rest/api/3/issue", { fields: {
        summary: title, project: { key: project }, issuetype: { id: input.data.issueType },
        assignee: { accountId: input.data.assignee }, labels: [label],
        description: { version: 1, type: "doc", content: [
          ...row.task.expected.split("\n").map((text) => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] })),
          { type: "paragraph", content: [{ type: "text", text: "Agenda asal · " + row.agenda.title, marks: [{ type: "link", attrs: { href } }] }] },
        ] },
      } });
    } catch (error) {
      const state = stateForError(error);
      const detail = state === "failed" ? "Jira menolak pembuatan issue. Periksa izin atau field wajib project."
        : "Hasil pembuatan belum terkonfirmasi. Coba periksa hasil sebelum mengirim ulang.";
      await database.update(jiraIssues).set({ state, detail, updatedAt: new Date() }).where(where);
      return { error: detail };
    }
  }
  if (!created?.key || !issueKey.test(created.key)) return { error: "Nomor issue Jira belum dapat diverifikasi." };
  const [saved] = await database.update(jiraIssues).set({
    issueKey: created.key, issueUrl: new URL("/browse/" + created.key, site.url).href,
    state: "backlog_failed", updatedAt: new Date(), detail: null,
  }).where(and(where, or(eq(jiraIssues.state, "creating"), eq(jiraIssues.state, "unknown")))).returning();
  if (!saved) redirect(self);
  await moveIssue(id, saved, access);
  redirect(self);
}
