import "server-only";
import { and, asc, between, eq, ilike, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { agendas, locations, participants, templates } from "@/db/schema";

export const statusLabels = { terjadwal: "Terjadwal", terlaksana: "Terlaksana", batal: "Batal" } as const;
export type AgendaStatus = keyof typeof statusLabels;

export async function listAgendas(unitId: string, filter: { start?: string; end?: string; q: string; status?: AgendaStatus }) {
  const { start, end, q, status } = filter;
  return db().select({ agenda: agendas, location: locations }).from(agendas)
    .leftJoin(locations, and(eq(agendas.locationId, locations.id), eq(locations.unitId, unitId)))
    .where(and(eq(agendas.unitId, unitId), start && end ? between(agendas.eventDate, start, end) : undefined,
      q ? ilike(agendas.title, `%${q.replace(/[\\%_]/g, "\\$&")}%`) : undefined,
      status ? eq(agendas.status, status) : undefined))
    .orderBy(agendas.eventDate, sql`${agendas.startTime} ASC NULLS LAST`, asc(agendas.title));
}

export async function getAgenda(unitId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return undefined;
  const [entry] = await db().select({ agenda: agendas, location: locations }).from(agendas)
    .leftJoin(locations, and(eq(agendas.locationId, locations.id), eq(locations.unitId, unitId)))
    .where(and(eq(agendas.unitId, unitId), eq(agendas.id, id)));
  return entry;
}

export async function getTemplate(unitId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return undefined;
  const [entry] = await db().select().from(templates).where(and(eq(templates.unitId, unitId), eq(templates.id, id)));
  return entry;
}

export function getLocations(unitId: string) {
  return db().select().from(locations).where(eq(locations.unitId, unitId)).orderBy(locations.name);
}

export function getParticipants(unitId: string) {
  return db().select().from(participants).where(eq(participants.unitId, unitId)).orderBy(participants.name);
}

export function getTemplates(unitId: string) {
  return db().select().from(templates).where(eq(templates.unitId, unitId)).orderBy(templates.title);
}

export function agendaPath(slug: string) {
  return `/unit/${slug}/agenda`;
}
