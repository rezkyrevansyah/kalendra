import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { jiraConnections } from "@/db/schema";

export type JiraDestination = { cloudId: string; boardId: number; projectKey: string; issueTypeId: string };

// Tujuan issue default unit. Kosong sampai admin memilihnya di Integrasi.
export async function jiraDestination(unitId: string): Promise<JiraDestination | undefined> {
  const [row] = await db().select().from(jiraConnections).where(eq(jiraConnections.unitId, unitId));
  if (!row?.cloudId || row.boardId === null || !row.projectKey || !row.issueTypeId) return;
  return { cloudId: row.cloudId, boardId: row.boardId, projectKey: row.projectKey, issueTypeId: row.issueTypeId };
}
