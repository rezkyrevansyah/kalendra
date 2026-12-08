import "server-only";

import { and, asc, between, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { agendaFollowUps, agendaResults, agendas } from "@/db/schema";
import { isoDate, today, week } from "@/agenda/dates";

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

export function listFollowUps(unitId: string, agendaId: string) {
  return db().select().from(agendaFollowUps)
    .where(and(eq(agendaFollowUps.unitId, unitId), eq(agendaFollowUps.agendaId, agendaId)))
    .orderBy(asc(agendaFollowUps.createdAt));
}

// Jumlah tindak lanjut pada agenda-agenda di periode rekap, dipisah menurut jenisnya.
export async function followUpTotals(unitId: string, period: { start: string; end: string }) {
  const rows = await db().select({ kind: agendaFollowUps.kind, total: sql<number>`count(*)::int` }).from(agendaFollowUps)
    .innerJoin(agendas, and(eq(agendaFollowUps.agendaId, agendas.id), eq(agendaFollowUps.unitId, agendas.unitId)))
    .where(and(eq(agendaFollowUps.unitId, unitId), between(agendas.eventDate, period.start, period.end),
      inArray(agendaFollowUps.state, ["done"])))
    .groupBy(agendaFollowUps.kind);
  return { notes: rows.find(({ kind }) => kind === "note")?.total ?? 0, issues: rows.find(({ kind }) => kind === "jira")?.total ?? 0 };
}

export function validPeriod(start: unknown, end: unknown) {
  if (typeof start === "string" && typeof end === "string" && isoDate(start) && isoDate(end) && start <= end) return { start, end };
}

export function readPeriod(start: unknown, end: unknown) {
  return validPeriod(start, end) ?? week(today());
}
