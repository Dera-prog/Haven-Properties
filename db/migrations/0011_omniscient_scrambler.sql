CREATE TABLE "landlord_payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"landlord_key" text NOT NULL,
	"landlord_name" text NOT NULL,
	"month" text NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"method" text DEFAULT 'transfer' NOT NULL,
	"reference" text,
	"note" text,
	"recorded_by" uuid,
	"paid_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "landlord_payouts" ADD CONSTRAINT "landlord_payouts_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landlord_payouts" ADD CONSTRAINT "landlord_payouts_recorded_by_users_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "landlord_payouts_workspace_month_idx" ON "landlord_payouts" USING btree ("workspace_id","landlord_key","month");