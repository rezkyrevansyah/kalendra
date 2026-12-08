CREATE TYPE "public"."task_status" AS ENUM('belum_mulai', 'dikerjakan', 'kendala', 'selesai');--> statement-breakpoint
CREATE TABLE "agenda_results" (
	"agendaId" uuid PRIMARY KEY NOT NULL,
	"unitId" uuid NOT NULL,
	"conclusion" text NOT NULL,
	"decisions" text DEFAULT '' NOT NULL,
	"noFollowUp" boolean DEFAULT false NOT NULL,
	"updatedBy" text NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jira_connections" (
	"unitId" uuid PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jira_issues" (
	"taskId" uuid PRIMARY KEY NOT NULL,
	"cloudId" text NOT NULL,
	"boardId" integer NOT NULL,
	"projectKey" text NOT NULL,
	"issueKey" text,
	"issueUrl" text,
	"state" text NOT NULL,
	"detail" text,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"taskId" uuid NOT NULL,
	"actorId" text NOT NULL,
	"status" "task_status" NOT NULL,
	"note" text NOT NULL,
	"source" text NOT NULL,
	"telegramUpdate" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_events_telegramUpdate_unique" UNIQUE("telegramUpdate")
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"agendaId" uuid NOT NULL,
	"title" text NOT NULL,
	"expected" text NOT NULL,
	"assigneeId" text NOT NULL,
	"dueDate" date NOT NULL,
	"status" "task_status" DEFAULT 'belum_mulai' NOT NULL,
	"progress" text DEFAULT '' NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_accounts" (
	"userId" text PRIMARY KEY NOT NULL,
	"telegramId" text NOT NULL,
	CONSTRAINT "telegram_accounts_telegramId_unique" UNIQUE("telegramId")
);
--> statement-breakpoint
CREATE TABLE "telegram_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"publicationId" uuid NOT NULL,
	"action" text NOT NULL,
	"state" text NOT NULL,
	"detail" text,
	"attemptedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_codes" (
	"digest" text PRIMARY KEY NOT NULL,
	"unitId" uuid NOT NULL,
	"userId" text NOT NULL,
	"purpose" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_groups" (
	"chatId" text PRIMARY KEY NOT NULL,
	"unitId" uuid NOT NULL,
	"title" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_prompts" (
	"telegramId" text PRIMARY KEY NOT NULL,
	"taskId" uuid NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"chatId" text NOT NULL,
	"periodStart" date NOT NULL,
	"messageId" integer,
	"agendaIds" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"state" text NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "telegram_publications_chatId_periodStart_unique" UNIQUE("chatId","periodStart")
);
--> statement-breakpoint
ALTER TABLE "agenda_results" ADD CONSTRAINT "agenda_results_agendaId_unitId_agendas_id_unitId_fk" FOREIGN KEY ("agendaId","unitId") REFERENCES "public"."agendas"("id","unitId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jira_connections" ADD CONSTRAINT "jira_connections_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jira_issues" ADD CONSTRAINT "jira_issues_taskId_tasks_id_fk" FOREIGN KEY ("taskId") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_events" ADD CONSTRAINT "task_events_taskId_tasks_id_fk" FOREIGN KEY ("taskId") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_agendaId_unitId_agendas_id_unitId_fk" FOREIGN KEY ("agendaId","unitId") REFERENCES "public"."agendas"("id","unitId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_attempts" ADD CONSTRAINT "telegram_attempts_publicationId_telegram_publications_id_fk" FOREIGN KEY ("publicationId") REFERENCES "public"."telegram_publications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_codes" ADD CONSTRAINT "telegram_codes_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_groups" ADD CONSTRAINT "telegram_groups_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_prompts" ADD CONSTRAINT "telegram_prompts_taskId_tasks_id_fk" FOREIGN KEY ("taskId") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_publications" ADD CONSTRAINT "telegram_publications_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_publications" ADD CONSTRAINT "telegram_publications_chatId_telegram_groups_chatId_fk" FOREIGN KEY ("chatId") REFERENCES "public"."telegram_groups"("chatId") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_events_taskId_createdAt_index" ON "task_events" USING btree ("taskId","createdAt");--> statement-breakpoint
CREATE INDEX "tasks_unitId_dueDate_index" ON "tasks" USING btree ("unitId","dueDate");--> statement-breakpoint
CREATE INDEX "tasks_agendaId_index" ON "tasks" USING btree ("agendaId");--> statement-breakpoint
CREATE INDEX "telegram_attempts_publicationId_attemptedAt_index" ON "telegram_attempts" USING btree ("publicationId","attemptedAt");--> statement-breakpoint
CREATE INDEX "telegram_groups_unitId_index" ON "telegram_groups" USING btree ("unitId");--> statement-breakpoint
CREATE INDEX "telegram_publications_unitId_periodStart_index" ON "telegram_publications" USING btree ("unitId","periodStart");