import "server-only";

import { z } from "zod";

export class JiraError extends Error {
  constructor(readonly status: number) { super("Jira mengembalikan HTTP " + status + "."); }
}

async function request<T>(path: string, access: string, body?: object): Promise<T> {
  const response = await fetch("https://api.atlassian.com" + path, {
    method: body ? "POST" : "GET",
    headers: { authorization: "Bearer " + access, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store", signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new JiraError(response.status);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const cloudId = z.uuid();
const site = z.object({ id: cloudId, name: z.string(), url: z.url() });
export type JiraSite = z.infer<typeof site>;
export type JiraBoard = { id: number; name: string };
export type JiraProject = { key: string; name: string };
export type JiraIssueType = { id: string; name: string; subtask: boolean };
export type JiraAssignee = { accountId: string; displayName: string; active: boolean };
export type JiraIssue = { id: string; key: string };

export async function jiraSites(access: string) {
  const result = await request<unknown>("/oauth/token/accessible-resources", access);
  return z.array(site).parse(result).filter(({ url }) => {
    const siteUrl = new URL(url);
    return siteUrl.protocol === "https:" && siteUrl.hostname.endsWith(".atlassian.net") && !siteUrl.port && !siteUrl.username && !siteUrl.password;
  });
}

export function jira<T>(access: string, cloud: string, endpoint: string, body?: object) {
  return request<T>("/ex/jira/" + cloudId.parse(cloud) + endpoint, access, body);
}

export async function jiraBoards(access: string, cloud: string) {
  const result = await jira<{ values: JiraBoard[] }>(access, cloud, "/rest/agile/1.0/board?type=scrum&maxResults=50");
  return result.values;
}

export async function jiraProjects(access: string, cloud: string, board: number) {
  const result = await jira<{ values: JiraProject[] }>(access, cloud, "/rest/agile/1.0/board/" + board + "/project?maxResults=50");
  return result.values;
}

export async function jiraIssueTypes(access: string, cloud: string, project: string) {
  const result = await jira<{ issueTypes: JiraIssueType[] }>(access, cloud,
    "/rest/api/3/issue/createmeta/" + encodeURIComponent(project) + "/issuetypes?maxResults=50");
  return result.issueTypes.filter((entry) => !entry.subtask);
}

export function jiraAssignees(access: string, cloud: string, project: string, lookup: { query?: string; accountId?: string } = {}) {
  const query = new URLSearchParams({ project, maxResults: "100", ...(lookup.query ? { query: lookup.query } : {}), ...(lookup.accountId ? { accountId: lookup.accountId } : {}) });
  return jira<JiraAssignee[]>(access, cloud, "/rest/api/3/user/assignable/search?" + query);
}
