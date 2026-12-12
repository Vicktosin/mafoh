ALTER TABLE "payments" ADD COLUMN "currency" text DEFAULT 'NGN' NOT NULL;--> statement-breakpoint
ALTER TABLE "prices" ADD COLUMN "amount_usd_cents" integer;--> statement-breakpoint
ALTER TABLE "prices" ADD COLUMN "list_usd_cents" integer;