CREATE TYPE "public"."salon_notice_kind" AS ENUM('booked', 'moved', 'cancelled');--> statement-breakpoint
CREATE TABLE "salon_notice" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "salon_notice_kind" NOT NULL,
	"appointment_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"previous_starts_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN "salon_notifications" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "salon_notice" ADD CONSTRAINT "salon_notice_appointment_id_appointment_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "salon_notice_pending_idx" ON "salon_notice" USING btree ("created_at") WHERE "salon_notice"."sent_at" is null;--> statement-breakpoint
ALTER TABLE "salon_notice" ENABLE ROW LEVEL SECURITY;