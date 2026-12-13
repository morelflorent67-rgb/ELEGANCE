CREATE TYPE "public"."salon_notice_channel" AS ENUM('site', 'app', 'waitlist');--> statement-breakpoint
ALTER TABLE "salon_notice" ADD COLUMN "channel" "salon_notice_channel" DEFAULT 'site' NOT NULL;--> statement-breakpoint
ALTER TABLE "salon_notice" ADD COLUMN "seen_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "salon_notice_created_idx" ON "salon_notice" USING btree ("created_at");