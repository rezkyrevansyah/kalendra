CREATE TABLE "agenda_follow_ups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"agendaId" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"assigneeName" text,
	"issueKey" text,
	"issueUrl" text,
	"state" text DEFAULT 'done' NOT NULL,
	"detail" text,
	"createdBy" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "jira_connections" ADD COLUMN "cloudId" text;--> statement-breakpoint
ALTER TABLE "jira_connections" ADD COLUMN "boardId" integer;--> statement-breakpoint
ALTER TABLE "jira_connections" ADD COLUMN "projectKey" text;--> statement-breakpoint
ALTER TABLE "jira_connections" ADD COLUMN "issueTypeId" text;--> statement-breakpoint
ALTER TABLE "agenda_follow_ups" ADD CONSTRAINT "agenda_follow_ups_agendaId_unitId_agendas_id_unitId_fk" FOREIGN KEY ("agendaId","unitId") REFERENCES "public"."agendas"("id","unitId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agenda_follow_ups_agendaId_createdAt_index" ON "agenda_follow_ups" USING btree ("agendaId","createdAt");