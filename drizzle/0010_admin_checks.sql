CREATE TABLE "admin_checks" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"admin_id" text,
	"subject" text NOT NULL,
	"is_approved" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dbs_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"number" text NOT NULL,
	"issued_on" date NOT NULL,
	"approved_at" timestamp with time zone,
	"note" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dbs_certificates_number" CHECK ("dbs_certificates"."number" ~ '^[0-9]{12}$')
);
--> statement-breakpoint
CREATE TABLE "dbs_files" (
	"id" uuid PRIMARY KEY NOT NULL,
	"certificate_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"content_type" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_checks" ADD CONSTRAINT "admin_checks_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_checks" ADD CONSTRAINT "admin_checks_admin_id_user_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dbs_certificates" ADD CONSTRAINT "dbs_certificates_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dbs_files" ADD CONSTRAINT "dbs_files_certificate_id_dbs_certificates_id_fk" FOREIGN KEY ("certificate_id") REFERENCES "public"."dbs_certificates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_checks_user_idx" ON "admin_checks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "dbs_certificates_user_idx" ON "dbs_certificates" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "dbs_files_order_idx" ON "dbs_files" USING btree ("certificate_id","position");