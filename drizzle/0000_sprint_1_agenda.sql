CREATE TYPE "public"."agenda_kind" AS ENUM('daring', 'luring', 'hibrida');--> statement-breakpoint
CREATE TYPE "public"."participant_kind" AS ENUM('individu', 'grup');--> statement-breakpoint
CREATE TYPE "public"."unit_role" AS ENUM('admin', 'notulis', 'pic', 'koordinator', 'anggota');--> statement-breakpoint
CREATE TYPE "public"."agenda_status" AS ENUM('terjadwal', 'terlaksana', 'batal');--> statement-breakpoint
CREATE TABLE "agendas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"title" text NOT NULL,
	"kind" "agenda_kind" NOT NULL,
	"startTime" time,
	"endTime" time,
	"meetingUrl" text,
	"locationId" uuid,
	"room" text,
	"participantIds" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"eventDate" date NOT NULL,
	"status" "agenda_status" DEFAULT 'terjadwal' NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agenda_time_order" CHECK ("agendas"."endTime" IS NULL OR ("agendas"."startTime" IS NOT NULL AND "agendas"."endTime" > "agendas"."startTime"))
);
--> statement-breakpoint
CREATE TABLE "locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"mapsUrl" text,
	CONSTRAINT "locations_id_unitId_unique" UNIQUE("id","unitId"),
	CONSTRAINT "locations_unitId_name_unique" UNIQUE("unitId","name")
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"unitId" uuid NOT NULL,
	"userId" text NOT NULL,
	"role" "unit_role" NOT NULL,
	CONSTRAINT "memberships_userId_unitId_pk" PRIMARY KEY("userId","unitId")
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" "participant_kind" NOT NULL,
	CONSTRAINT "participants_id_unitId_unique" UNIQUE("id","unitId"),
	CONSTRAINT "participants_unitId_kind_name_unique" UNIQUE("unitId","kind","name")
);
--> statement-breakpoint
CREATE TABLE "agenda_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"title" text NOT NULL,
	"kind" "agenda_kind" NOT NULL,
	"startTime" time,
	"endTime" time,
	"meetingUrl" text,
	"locationId" uuid,
	"room" text,
	"participantIds" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	CONSTRAINT "template_time_order" CHECK ("agenda_templates"."endTime" IS NULL OR ("agenda_templates"."startTime" IS NOT NULL AND "agenda_templates"."endTime" > "agenda_templates"."startTime"))
);
--> statement-breakpoint
CREATE TABLE "units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "units_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "agendas" ADD CONSTRAINT "agendas_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agendas" ADD CONSTRAINT "agendas_locationId_unitId_locations_id_unitId_fk" FOREIGN KEY ("locationId","unitId") REFERENCES "public"."locations"("id","unitId") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "locations" ADD CONSTRAINT "locations_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participants" ADD CONSTRAINT "participants_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agenda_templates" ADD CONSTRAINT "agenda_templates_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agenda_templates" ADD CONSTRAINT "agenda_templates_locationId_unitId_locations_id_unitId_fk" FOREIGN KEY ("locationId","unitId") REFERENCES "public"."locations"("id","unitId") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agendas_unitId_eventDate_index" ON "agendas" USING btree ("unitId","eventDate");--> statement-breakpoint
CREATE INDEX "agenda_templates_unitId_title_index" ON "agenda_templates" USING btree ("unitId","title");