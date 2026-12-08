import "server-only";

import { z } from "zod";
import { jira, JiraError, jiraSites } from "@/jira/client";
import { jiraAccess } from "@/jira/oauth";
import { appOrigin } from "@/ui/app-origin";
import { backlog, issueKey, type BacklogFilter } from "./chat-intent";
import { button, chatReply, findChatAction, linkButton, menuButton, saveChatAction, shortText, type ChatMember } from "./chat-session";

const filters = [
  [button("Semua", "chat:backlog:all"), button("Prioritas tinggi", "chat:backlog:high")],
  [button("Belum ditugaskan", "chat:backlog:unassigned"), menuButton],
];
const fields = "summary,status,priority,assignee";
const pageContext = z.object({ filter: backlog, next: z.string().min(1) });
const issue = z.object({
  key: issueKey,
  fields: z.object({
    summary: z.string(),
    status: z.object({ name: z.string() }),
    priority: z.object({ name: z.string() }).nullish(),
    assignee: z.object({ displayName: z.string() }).nullish(),
  }),
});
const page = z.object({ issues: z.array(issue), nextPageToken: z.string().nullish(), isLast: z.boolean().optional() });

async function jiraPilot(member: ChatMember) {
  if (member.role !== "admin") return { error: "Backlog dan issue Jira tersedia untuk admin DDIT pemilik otorisasi Jira." } as const;
  const access = await jiraAccess(member.unitId, member.userId);
  const host = "kalendra-uji.atlassian.net";
  const project = "KUJ";
  const board = 2;
  if (!access) return { error: "Gunakan akun admin yang memberi otorisasi Jira. Jika koneksi dibuat sebelumnya, hubungkan ulang Jira dari Pengaturan Integrasi." } as const;
  const site = (await jiraSites(access)).find(({ url }) => new URL(url).hostname === host);
  if (!site) return { error: "Koneksi admin tidak memiliki akses ke site Jira uji Kalendra." } as const;
  return { access, cloud: site.id, origin: "https://" + host, project, board } as const;
}

function summary(entry: z.infer<typeof issue>, origin: string) {
  return entry.key + " · " + shortText(entry.fields.summary, 140) + "\n"
    + shortText(entry.fields.status.name, 32) + " · " + shortText(entry.fields.priority?.name ?? "Tanpa prioritas", 28)
    + " · " + shortText(entry.fields.assignee?.displayName ?? "Belum ditugaskan", 45) + "\n" + origin + "/browse/" + entry.key;
}

export async function showJira(member: ChatMember, chatId: string,
  options: { key: string } | { filter: BacklogFilter; next?: string } | { action: string }, edit?: number) {
  let result: { text: string; buttons: typeof filters } | undefined;
  try {
    const pilot = await jiraPilot(member);
    if ("error" in pilot && pilot.error) {
      const url = appOrigin() + "/unit/ddit/pengaturan/integrasi";
      const settings = linkButton("Buka Integrasi", url);
      const extra = member.role === "admin" && !url.startsWith("https:") ? "\n" + url : "";
      result = { text: pilot.error + extra, buttons: member.role === "admin" ? [[settings, menuButton]] : [[menuButton]] };
    } else if ("key" in options) {
      if (!options.key.startsWith(pilot.project + "-")) {
        result = { text: "Gunakan nomor issue project " + pilot.project + ", misalnya /jira " + pilot.project + "-1.", buttons: [[menuButton]] };
      } else {
        const data = issue.parse(await jira<unknown>(pilot.access, pilot.cloud, "/rest/api/3/issue/" + options.key + "?fields=" + fields));
        result = { text: data.key.startsWith(pilot.project + "-") ? summary(data, pilot.origin) : "Issue tidak tersedia di project uji " + pilot.project + ".", buttons: [[menuButton]] };
      }
    } else {
      const parsed = "filter" in options ? { success: true as const, data: options } :
        pageContext.safeParse((await findChatAction(chatId, "jira-page", { id: options.action }))?.context);
      if (!parsed.success) {
        result = { text: "Halaman ini sudah kedaluwarsa. Pilih filter untuk membuka backlog lagi.", buttons: filters };
      } else {
        const { filter, next } = parsed.data;
        const jql = ["project = " + pilot.project];
        if (filter.high) jql.push('priority in (Highest, High)');
        if (filter.unassigned) jql.push("assignee is EMPTY");
        if (filter.bugs) jql.push("issuetype = Bug");
        const params = new URLSearchParams({ fields, maxResults: "10", jql: jql.join(" AND ") });
        if (next) params.set("nextPageToken", next);
        const data = page.parse(await jira<unknown>(pilot.access, pilot.cloud,
          "/rest/software/1.0/board/" + pilot.board + "/backlog?" + params));
        const lines = data.issues.filter((entry) => entry.key.startsWith(pilot.project + "-")).map((entry) => summary(entry, pilot.origin));
        const caption = ["Backlog DDIT", ...(filter.high ? ["Prioritas tinggi"] : []), ...(filter.unassigned ? ["Belum ditugaskan"] : []), ...(filter.bugs ? ["Bug"] : [])].join(" · ");
        const text = caption + "\n\n" + (lines.length ? lines.join("\n\n") : "Tidak ada issue untuk filter ini.");
        const nextId = data.nextPageToken && !data.isLast ? await saveChatAction(chatId, "jira-page", { filter, next: data.nextPageToken }) : undefined;
        result = { text, buttons: nextId ? [[button("Lihat berikutnya", "chat:jira-page:" + nextId)], ...filters] : filters };
      }
    }
  } catch (error) {
    if (error instanceof JiraError) console.warn("Chat Jira Kalendra HTTP " + error.status);
    const detail = "key" in options;
    const retry = "action" in options ? "chat:jira-page:" + options.action
      : "filter" in options ? "chat:backlog:" + Number(options.filter.high) + Number(options.filter.unassigned) + Number(options.filter.bugs)
      : "chat:jira:" + options.key;
    result = { text: detail ? error instanceof JiraError && error.status === 404 ? "Issue tidak ditemukan atau akses sudah berubah." : "Issue Jira belum bisa dimuat."
      : "Backlog Jira belum bisa dimuat.", buttons: detail ? [[button("Coba lagi", "chat:jira:" + options.key), menuButton]]
      : [[button("Coba lagi", retry)], ...filters] };
  }
  await chatReply(chatId, result.text, result.buttons, edit);
}
