CREATE TABLE "time_off" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"starts_at" timestamp NOT NULL,
	"ends_at" timestamp NOT NULL,
	"note" text NOT NULL,
	CONSTRAINT "time_off_order" CHECK ("time_off"."ends_at" > "time_off"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "tutor_availability" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"weekdays" smallint[],
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"booking_mode" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutor_availability_booking_mode" CHECK ("tutor_availability"."booking_mode" IN ('direct', 'message')),
	CONSTRAINT "tutor_availability_order" CHECK ("tutor_availability"."end_time" > "tutor_availability"."start_time" AND "tutor_availability"."end_date" >= "tutor_availability"."start_date"),
	CONSTRAINT "tutor_availability_days" CHECK ("tutor_availability"."weekdays" IS NOT NULL OR "tutor_availability"."end_date" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "time_off" ADD CONSTRAINT "time_off_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_availability" ADD CONSTRAINT "tutor_availability_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "time_off_user_idx" ON "time_off" USING btree ("user_id","ends_at");--> statement-breakpoint
CREATE INDEX "tutor_availability_user_idx" ON "tutor_availability" USING btree ("user_id");