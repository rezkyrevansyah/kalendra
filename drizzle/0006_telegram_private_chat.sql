CREATE TABLE "telegram_chat_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"telegramId" text NOT NULL,
	"kind" text NOT NULL,
	"context" jsonb NOT NULL,
	"messageId" integer,
	"expiresAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "telegram_update_receipts" (
	"id" text PRIMARY KEY NOT NULL,
	"receivedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "jira_connections" ADD COLUMN "authorizedBy" text;--> statement-breakpoint
CREATE INDEX "telegram_chat_actions_telegramId_kind_index" ON "telegram_chat_actions" USING btree ("telegramId","kind");