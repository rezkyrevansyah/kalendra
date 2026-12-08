ALTER TABLE "telegram_publications" DROP CONSTRAINT "telegram_publications_chatId_periodStart_unique";--> statement-breakpoint
ALTER TABLE "telegram_publications" ADD COLUMN "periodEnd" date;--> statement-breakpoint
UPDATE "telegram_publications" SET "periodEnd" = "periodStart" + 6;--> statement-breakpoint
ALTER TABLE "telegram_publications" ALTER COLUMN "periodEnd" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "telegram_publications" ADD COLUMN "dates" date[] DEFAULT '{}'::date[] NOT NULL;--> statement-breakpoint
ALTER TABLE "telegram_publications" ADD CONSTRAINT "telegram_publications_chatId_periodStart_periodEnd_dates_unique" UNIQUE("chatId","periodStart","periodEnd","dates");
