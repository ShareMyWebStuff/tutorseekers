CREATE TABLE "profile_about" (
	"user_id" text PRIMARY KEY NOT NULL,
	"about_you" text DEFAULT '' NOT NULL,
	"experience" text DEFAULT '' NOT NULL,
	"methods" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_about_changes" (
	"user_id" text PRIMARY KEY NOT NULL,
	"about_you" text DEFAULT '' NOT NULL,
	"experience" text DEFAULT '' NOT NULL,
	"methods" text DEFAULT '' NOT NULL,
	"about_you_note" text,
	"experience_note" text,
	"methods_note" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_title_changes" (
	"user_id" text PRIMARY KEY NOT NULL,
	"profile_title" text NOT NULL,
	"note" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "profile_title" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "teaches_at_home" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "travel_miles" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "teaches_online" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "qualified_teacher" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "in_education" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "has_degree" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profile_about" ADD CONSTRAINT "profile_about_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_about_changes" ADD CONSTRAINT "profile_about_changes_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_title_changes" ADD CONSTRAINT "profile_title_changes_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;