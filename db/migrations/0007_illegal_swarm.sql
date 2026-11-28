ALTER TABLE "activity" ADD COLUMN "meta" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "deal_amount_kobo" bigint DEFAULT 0 NOT NULL;