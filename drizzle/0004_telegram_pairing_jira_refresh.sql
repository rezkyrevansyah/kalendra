CREATE TABLE "telegram_task_shares" (
	"taskId" uuid NOT NULL,
	"chatId" text NOT NULL,
	"messageId" integer,
	"state" text NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "telegram_task_shares_taskId_chatId_pk" PRIMARY KEY("taskId","chatId")
);
--> statement-breakpoint
ALTER TABLE "jira_connections" ADD COLUMN "refreshingUntil" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "telegram_codes" ADD COLUMN "confirmed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "telegram_task_shares" ADD CONSTRAINT "telegram_task_shares_taskId_tasks_id_fk" FOREIGN KEY ("taskId") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_task_shares" ADD CONSTRAINT "telegram_task_shares_chatId_telegram_groups_chatId_fk" FOREIGN KEY ("chatId") REFERENCES "public"."telegram_groups"("chatId") ON DELETE no action ON UPDATE no action;