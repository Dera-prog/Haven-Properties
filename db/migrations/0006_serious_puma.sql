ALTER TABLE "properties" ADD COLUMN "landlord_name" text;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "landlord_phone" text;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "listing_status" text DEFAULT 'available' NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "party_name" text;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "agent_fee_kobo" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "closed_at" timestamp with time zone;