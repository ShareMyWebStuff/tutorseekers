CREATE TABLE "language_levels" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "language_levels_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "languages" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "languages_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "profile_languages" (
	"user_id" text NOT NULL,
	"language_id" integer NOT NULL,
	"is_native" boolean NOT NULL,
	"spoken_level_id" integer NOT NULL,
	"written_level_id" integer NOT NULL,
	CONSTRAINT "profile_languages_user_id_language_id_pk" PRIMARY KEY("user_id","language_id")
);
--> statement-breakpoint
CREATE TABLE "profile_subjects" (
	"user_id" text NOT NULL,
	"subject_id" integer NOT NULL,
	"group_code" text NOT NULL,
	"position" smallint NOT NULL,
	"in_person_pence" integer,
	"online_pence" integer,
	CONSTRAINT "profile_subjects_user_id_subject_id_group_code_position_pk" PRIMARY KEY("user_id","subject_id","group_code","position"),
	CONSTRAINT "profile_subjects_has_rate" CHECK (coalesce("profile_subjects"."in_person_pence", 0) > 0 OR coalesce("profile_subjects"."online_pence", 0) > 0)
);
--> statement-breakpoint
ALTER TABLE "profile_languages" ADD CONSTRAINT "profile_languages_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_languages" ADD CONSTRAINT "profile_languages_language_id_languages_id_fk" FOREIGN KEY ("language_id") REFERENCES "public"."languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_languages" ADD CONSTRAINT "profile_languages_spoken_level_id_language_levels_id_fk" FOREIGN KEY ("spoken_level_id") REFERENCES "public"."language_levels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_languages" ADD CONSTRAINT "profile_languages_written_level_id_language_levels_id_fk" FOREIGN KEY ("written_level_id") REFERENCES "public"."language_levels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_subjects" ADD CONSTRAINT "profile_subjects_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_subjects" ADD CONSTRAINT "profile_subjects_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_subjects" ADD CONSTRAINT "profile_subjects_level_fk" FOREIGN KEY ("group_code","position") REFERENCES "public"."subject_levels"("group_code","position") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_subjects_search_idx" ON "profile_subjects" USING btree ("subject_id","group_code","position");