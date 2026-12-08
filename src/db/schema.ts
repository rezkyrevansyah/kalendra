import { sql } from "drizzle-orm";
import { boolean, check, date, foreignKey, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, time, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const roles = pgEnum("unit_role", ["admin", "notulis", "pic", "koordinator", "anggota"]);
export const kinds = pgEnum("agenda_kind", ["daring", "luring", "hibrida"]);
export const statuses = pgEnum("agenda_status", ["terjadwal", "terlaksana", "batal"]);
export const participantKinds = pgEnum("participant_kind", ["individu", "grup"]);

export const units = pgTable("units", {
  id: uuid().defaultRandom().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
});

export const memberships = pgTable("memberships", {
  unitId: uuid().notNull().references(() => units.id),
  userId: text().notNull(),
  role: roles().notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.unitId] })]);

export const locations = pgTable("locations", {
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull().references(() => units.id),
  name: text().notNull(),
  address: text().notNull(),
  mapsUrl: text(),
}, (table) => [unique().on(table.id, table.unitId), unique().on(table.unitId, table.name)]);

export const participants = pgTable("participants", {
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull().references(() => units.id),
  name: text().notNull(),
  kind: participantKinds().notNull(),
}, (table) => [unique().on(table.id, table.unitId), unique().on(table.unitId, table.kind, table.name)]);

const activityFields = () => ({
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull().references(() => units.id),
  title: text().notNull(),
  kind: kinds().notNull(),
  startTime: time(),
  endTime: time(),
  meetingUrl: text(),
  locationId: uuid(),
  room: text(),
  participantIds: uuid().array().notNull().default(sql`'{}'::uuid[]`),
});

export const templates = pgTable("agenda_templates", {
  ...activityFields(),
  name: text(),
}, (table) => [
  index().on(table.unitId, table.title),
  foreignKey({ columns: [table.locationId, table.unitId], foreignColumns: [locations.id, locations.unitId] }),
  check("template_time_order", sql`${table.endTime} IS NULL OR (${table.startTime} IS NOT NULL AND ${table.endTime} > ${table.startTime})`),
]);

export const agendas = pgTable("agendas", {
  ...activityFields(),
  eventDate: date().notNull(),
  status: statuses().notNull().default("terjadwal"),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index().on(table.unitId, table.eventDate),
  unique().on(table.id, table.unitId),
  foreignKey({ columns: [table.locationId, table.unitId], foreignColumns: [locations.id, locations.unitId] }),
  check("agenda_time_order", sql`${table.endTime} IS NULL OR (${table.startTime} IS NOT NULL AND ${table.endTime} > ${table.startTime})`),
]);

export const attachmentFiles = pgTable("attachment_files", {
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull().references(() => units.id),
  uploadedBy: text().notNull(),
  name: text().notNull(),
  contentType: text().notNull(),
  size: integer().notNull(),
  objectKey: text().unique(),
}, (table) => [
  unique().on(table.id, table.unitId),
  check("attachment_size_positive", sql`${table.size} > 0`),
]);

export const agendaAttachments = pgTable("agenda_attachments", {
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull(),
  agendaId: uuid().notNull(),
  fileId: uuid().notNull(),
  shareToken: text().unique(),
}, (table) => [
  unique().on(table.agendaId, table.fileId),
  foreignKey({ columns: [table.agendaId, table.unitId], foreignColumns: [agendas.id, agendas.unitId] }).onDelete("cascade"),
  foreignKey({ columns: [table.fileId, table.unitId], foreignColumns: [attachmentFiles.id, attachmentFiles.unitId] }),
]);

export const agendaResults = pgTable("agenda_results", {
  agendaId: uuid().primaryKey(),
  unitId: uuid().notNull(),
  conclusion: text().notNull(),
  decisions: text().notNull().default(""),
  noFollowUp: boolean().notNull().default(false),
  updatedBy: text().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [foreignKey({ columns: [table.agendaId, table.unitId], foreignColumns: [agendas.id, agendas.unitId] }).onDelete("cascade")]);

export const taskStatuses = pgEnum("task_status", ["belum_mulai", "dikerjakan", "kendala", "selesai"]);

export const tasks = pgTable("tasks", {
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull(),
  agendaId: uuid().notNull(),
  title: text().notNull(),
  expected: text().notNull(),
  assigneeId: text().notNull(),
  dueDate: date().notNull(),
  status: taskStatuses().notNull().default("belum_mulai"),
  progress: text().notNull().default(""),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index().on(table.unitId, table.dueDate), index().on(table.agendaId),
  foreignKey({ columns: [table.agendaId, table.unitId], foreignColumns: [agendas.id, agendas.unitId] }).onDelete("cascade"),
]);

export const taskEvents = pgTable("task_events", {
  id: uuid().defaultRandom().primaryKey(),
  taskId: uuid().notNull().references(() => tasks.id, { onDelete: "cascade" }),
  actorId: text().notNull(),
  status: taskStatuses().notNull(),
  note: text().notNull(),
  source: text().notNull(),
  telegramUpdate: text().unique(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [index().on(table.taskId, table.createdAt)]);

// Tindak lanjut agenda: catatan biasa atau issue Jira. Tabel tasks lama tetap ada sebagai arsip.
export const agendaFollowUps = pgTable("agenda_follow_ups", {
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull(),
  agendaId: uuid().notNull(),
  kind: text().notNull(),
  title: text().notNull(),
  body: text().notNull().default(""),
  assigneeName: text(),
  issueKey: text(),
  issueUrl: text(),
  state: text().notNull().default("done"),
  detail: text(),
  createdBy: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index().on(table.agendaId, table.createdAt),
  foreignKey({ columns: [table.agendaId, table.unitId], foreignColumns: [agendas.id, agendas.unitId] }).onDelete("cascade"),
]);

export const telegramGroups = pgTable("telegram_groups", {
  chatId: text().primaryKey(),
  unitId: uuid().notNull().references(() => units.id),
  title: text().notNull(),
}, (table) => [index().on(table.unitId)]);

export const telegramCodes = pgTable("telegram_codes", {
  digest: text().primaryKey(),
  unitId: uuid().notNull().references(() => units.id),
  userId: text().notNull(),
  purpose: text().notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  confirmed: boolean().notNull().default(false),
});

export const telegramAccounts = pgTable("telegram_accounts", {
  userId: text().primaryKey(),
  telegramId: text().notNull().unique(),
});

export const telegramPrompts = pgTable("telegram_prompts", {
  telegramId: text().primaryKey(),
  taskId: uuid().notNull().references(() => tasks.id, { onDelete: "cascade" }),
  messageId: integer(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
});

export const telegramUpdateReceipts = pgTable("telegram_update_receipts", {
  id: text().primaryKey(),
  receivedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const telegramChatActions = pgTable("telegram_chat_actions", {
  id: uuid().defaultRandom().primaryKey(),
  telegramId: text().notNull(),
  kind: text().notNull(),
  context: jsonb().notNull(),
  messageId: integer(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
}, (table) => [index().on(table.telegramId, table.kind)]);

export const telegramPublications = pgTable("telegram_publications", {
  id: uuid().defaultRandom().primaryKey(),
  unitId: uuid().notNull().references(() => units.id),
  chatId: text().notNull().references(() => telegramGroups.chatId),
  periodStart: date().notNull(),
  periodEnd: date().notNull(),
  // Kosong berarti semua tanggal pada rentang. Terisi berarti hanya tanggal-tanggal tersebut. Satu baris adalah satu pengiriman.
  dates: date().array().notNull().default(sql`'{}'::date[]`),
  messageId: integer(),
  agendaIds: uuid().array().notNull().default(sql`'{}'::uuid[]`),
  state: text().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [index().on(table.unitId, table.periodStart)]);

export const telegramAttempts = pgTable("telegram_attempts", {
  id: uuid().defaultRandom().primaryKey(),
  publicationId: uuid().notNull().references(() => telegramPublications.id),
  action: text().notNull(),
  state: text().notNull(),
  detail: text(),
  attemptedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [index().on(table.publicationId, table.attemptedAt)]);

export const telegramTaskShares = pgTable("telegram_task_shares", {
  taskId: uuid().notNull().references(() => tasks.id, { onDelete: "cascade" }),
  chatId: text().notNull().references(() => telegramGroups.chatId),
  messageId: integer(),
  state: text().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.taskId, table.chatId] })]);

export const jiraConnections = pgTable("jira_connections", {
  unitId: uuid().primaryKey().references(() => units.id),
  authorizedBy: text(),
  // Tujuan issue default, dipilih sekali di pengaturan Integrasi.
  cloudId: text(),
  boardId: integer(),
  projectKey: text(),
  issueTypeId: text(),
  secret: text().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  refreshingUntil: timestamp({ withTimezone: true }),
});

export const jiraIssues = pgTable("jira_issues", {
  taskId: uuid().primaryKey().references(() => tasks.id, { onDelete: "cascade" }),
  cloudId: text().notNull(),
  boardId: integer().notNull(),
  projectKey: text().notNull(),
  issueKey: text(),
  issueUrl: text(),
  state: text().notNull(),
  detail: text(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
