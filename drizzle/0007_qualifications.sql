CREATE TABLE "qualification_subjects" (
	"qualification_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"subject" text NOT NULL,
	"grade" text NOT NULL,
	CONSTRAINT "qualification_subjects_qualification_id_position_pk" PRIMARY KEY("qualification_id","position")
);
--> statement-breakpoint
CREATE TABLE "qualifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"institute" text NOT NULL,
	"level" text NOT NULL,
	"year" smallint NOT NULL,
	"file_id" uuid NOT NULL,
	"file_type" text NOT NULL,
	"approved_at" timestamp with time zone,
	"note" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "qualifications_file_id_unique" UNIQUE("file_id")
);
--> statement-breakpoint
ALTER TABLE "qualification_subjects" ADD CONSTRAINT "qualification_subjects_qualification_id_qualifications_id_fk" FOREIGN KEY ("qualification_id") REFERENCES "public"."qualifications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qualifications" ADD CONSTRAINT "qualifications_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "qualifications_user_idx" ON "qualifications" USING btree ("user_id");