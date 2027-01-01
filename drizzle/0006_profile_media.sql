CREATE TABLE "profile_media" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"content_type" text NOT NULL,
	"approved_at" timestamp with time zone,
	"note" text,
	"is_active" boolean DEFAULT false NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_media_kind" CHECK ("profile_media"."kind" IN ('photo', 'video')),
	CONSTRAINT "profile_media_active_is_approved" CHECK (NOT "profile_media"."is_active" OR "profile_media"."approved_at" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "profile_media" ADD CONSTRAINT "profile_media_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_media_user_idx" ON "profile_media" USING btree ("user_id","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_media_active_idx" ON "profile_media" USING btree ("user_id","kind") WHERE "profile_media"."is_active";