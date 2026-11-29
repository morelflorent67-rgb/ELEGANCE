ALTER TYPE "public"."loyalty_entry_kind" ADD VALUE 'referral';--> statement-breakpoint
ALTER TYPE "public"."loyalty_entry_kind" ADD VALUE 'referral_reversal';--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN "referral_code" text;--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN "referred_by_customer_id" uuid;--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN "referred_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "loyalty_entry" ADD COLUMN "referral_customer_id" uuid;--> statement-breakpoint
ALTER TABLE "salon_settings" ADD COLUMN "referral_points" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "customer" ADD CONSTRAINT "customer_referred_by_customer_id_customer_id_fk" FOREIGN KEY ("referred_by_customer_id") REFERENCES "public"."customer"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_entry" ADD CONSTRAINT "loyalty_entry_referral_customer_id_customer_id_fk" FOREIGN KEY ("referral_customer_id") REFERENCES "public"."customer"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "customer_referral_code_unique" ON "customer" USING btree ("referral_code");--> statement-breakpoint
CREATE INDEX "customer_referred_by_idx" ON "customer" USING btree ("referred_by_customer_id");--> statement-breakpoint
ALTER TABLE "customer" ADD CONSTRAINT "customer_referral_code" CHECK ("customer"."referral_code" is null or "customer"."referral_code" ~ '^[A-HJ-NP-Z2-9]{6}$');--> statement-breakpoint
ALTER TABLE "customer" ADD CONSTRAINT "customer_referral_self" CHECK ("customer"."referred_by_customer_id" is null or ("customer"."referred_by_customer_id" <> "customer"."id" and "customer"."referred_at" is not null));--> statement-breakpoint
ALTER TABLE "loyalty_entry" ADD CONSTRAINT "loyalty_entry_referral" CHECK (("loyalty_entry"."kind"::text in ('referral', 'referral_reversal')) = ("loyalty_entry"."referral_customer_id" is not null));--> statement-breakpoint
ALTER TABLE "salon_settings" ADD CONSTRAINT "salon_settings_referral" CHECK ("salon_settings"."referral_points" >= 0 and "salon_settings"."referral_points" <= 1000);