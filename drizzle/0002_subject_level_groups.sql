CREATE TABLE "subject_level_groups" (
	"subject_id" integer NOT NULL,
	"group_code" text NOT NULL,
	CONSTRAINT "subject_level_groups_subject_id_group_code_pk" PRIMARY KEY("subject_id","group_code")
);
--> statement-breakpoint
ALTER TABLE "subject_level_groups" ADD CONSTRAINT "subject_level_groups_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE no action ON UPDATE no action;