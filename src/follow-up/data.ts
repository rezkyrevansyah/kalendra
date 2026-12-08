import "server-only";

import { and, between, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { agendaResults, agendas, jiraIssues, tasks, taskEvents } from "@/db/schema";
import { isoDate, today, week } from "@/agenda/dates";
import { taskLabels } from "./status";

export function resultsList(unitId: string, filters: { start?: string; end?: string; q?: string; missing?: boolean }) {
  const q = filters.q?.replace(/[\\%_]/g, "\\$&");
  const search = "%" + q + "%";
  return db().select({ agenda: agendas, result: agendaResults }).from(agendas)
    .leftJoin(agendaResults, eq(agendaResults.agendaId, agendas.id))
    .where(and(eq(agendas.unitId, unitId), eq(agendas.status, "terlaksana"),
      filters.start && filters.end ? between(agendas.eventDate, filters.start, filters.end) : undefined,
      filters.missing ? sql`${agendaResults.agendaId} is null` : undefined,
      q ? or(ilike(agendas.title, search), ilike(agendaResults.conclusion, search), ilike(agendaResults.decisions, search)) : undefined,
    )).orderBy(desc(agendas.eventDate), agendas.title);
}

export async function getResult(unitId: string, agendaId: string) {
  const [result] = await db().select().from(agendaResults).where(and(eq(agendaResults.unitId, unitId), eq(agendaResults.agendaId, agendaId)));
  return result;
}

export function unitMembers(unitId: string) {
  return db().execute<{ id: string; name: string }>(sql`
    select u.id::text, u.name from memberships m join neon_auth."user" u on u.id::text = m."userId"
    where m."unitId" = ${unitId} order by u.name
  `).then((result) => result.rows);
}

export function listTasks(unitId: string, filters: {
  start?: string; end?: string; agendaId?: string; assignee?: string; overdue?: boolean; status?: keyof typeof taskLabels;
} = {}) {
  return db().select({ task: tasks, agenda: agendas, jira: jiraIssues }).from(tasks)
    .innerJoin(agendas, and(eq(tasks.agendaId, agendas.id), eq(tasks.unitId, agendas.unitId)))
    .leftJoin(jiraIssues, eq(jiraIssues.taskId, tasks.id))
    .where(and(eq(tasks.unitId, unitId), filters.agendaId ? eq(tasks.agendaId, filters.agendaId) : undefined,
      filters.assignee ? eq(tasks.assigneeId, filters.assignee) : undefined,
      filters.start && filters.end ? between(agendas.eventDate, filters.start, filters.end) : undefined,
      filters.status ? eq(tasks.status, filters.status) : undefined,
      filters.overdue ? sql`${tasks.dueDate} < ${today()}::date and ${tasks.status} <> 'selesai'` : undefined,
    )).orderBy(tasks.dueDate, tasks.title);
}

export async function taskDetail(unitId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db().select({ task: tasks, agenda: agendas, jira: jiraIssues }).from(tasks)
    .innerJoin(agendas, and(eq(tasks.agendaId, agendas.id), eq(tasks.unitId, agendas.unitId)))
    .leftJoin(jiraIssues, eq(jiraIssues.taskId, tasks.id))
    .where(and(eq(tasks.unitId, unitId), eq(tasks.id, id)));
  return row;
}

export function taskHistory(id: string) {
  return db().execute<{ id: string; name: string | null; note: string; status: keyof typeof taskLabels; source: string; createdAt: string }>(sql`
    select e.id, u.name, e.note, e.status, e.source, e."createdAt"
    from ${taskEvents} e left join neon_auth."user" u on u.id::text = e."actorId"
    where e."taskId" = ${id} order by e."createdAt" desc limit 100
  `).then((result) => result.rows);
}

export function validPeriod(start: unknown, end: unknown) {
  if (typeof start === "string" && typeof end === "string" && isoDate(start) && isoDate(end) && start <= end) return { start, end };
}

export function readPeriod(start: unknown, end: unknown) {
  return validPeriod(start, end) ?? week(today());
}
