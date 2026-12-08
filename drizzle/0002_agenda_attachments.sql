CREATE TABLE "agenda_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"agendaId" uuid NOT NULL,
	"fileId" uuid NOT NULL,
	"shareToken" text,
	CONSTRAINT "agenda_attachments_shareToken_unique" UNIQUE("shareToken"),
	CONSTRAINT "agenda_attachments_agendaId_fileId_unique" UNIQUE("agendaId","fileId")
);
--> statement-breakpoint
CREATE TABLE "attachment_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unitId" uuid NOT NULL,
	"uploadedBy" text NOT NULL,
	"name" text NOT NULL,
	"contentType" text NOT NULL,
	"size" integer NOT NULL,
	"objectKey" text,
	CONSTRAINT "attachment_files_objectKey_unique" UNIQUE("objectKey"),
	CONSTRAINT "attachment_files_id_unitId_unique" UNIQUE("id","unitId"),
	CONSTRAINT "attachment_size_positive" CHECK ("attachment_files"."size" > 0)
);
--> statement-breakpoint
ALTER TABLE "agendas" ADD CONSTRAINT "agendas_id_unitId_unique" UNIQUE("id","unitId");--> statement-breakpoint
ALTER TABLE "agenda_attachments" ADD CONSTRAINT "agenda_attachments_agendaId_unitId_agendas_id_unitId_fk" FOREIGN KEY ("agendaId","unitId") REFERENCES "public"."agendas"("id","unitId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agenda_attachments" ADD CONSTRAINT "agenda_attachments_fileId_unitId_attachment_files_id_unitId_fk" FOREIGN KEY ("fileId","unitId") REFERENCES "public"."attachment_files"("id","unitId") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attachment_files" ADD CONSTRAINT "attachment_files_unitId_units_id_fk" FOREIGN KEY ("unitId") REFERENCES "public"."units"("id") ON DELETE no action ON UPDATE no action;
