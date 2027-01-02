CREATE TABLE "favourites" (
	"user_id" text NOT NULL,
	"tutor_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favourites_user_id_tutor_id_pk" PRIMARY KEY("user_id","tutor_id"),
	CONSTRAINT "favourites_not_own" CHECK ("favourites"."user_id" <> "favourites"."tutor_id")
);
--> statement-breakpoint
CREATE TABLE "profile_visits" (
	"visitor_id" text NOT NULL,
	"tutor_id" text NOT NULL,
	"visited_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_visits_visitor_id_tutor_id_pk" PRIMARY KEY("visitor_id","tutor_id"),
	CONSTRAINT "profile_visits_not_own" CHECK ("profile_visits"."visitor_id" <> "profile_visits"."tutor_id")
);
--> statement-breakpoint
ALTER TABLE "favourites" ADD CONSTRAINT "favourites_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favourites" ADD CONSTRAINT "favourites_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_visits" ADD CONSTRAINT "profile_visits_visitor_id_user_id_fk" FOREIGN KEY ("visitor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_visits" ADD CONSTRAINT "profile_visits_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "favourites_tutor_idx" ON "favourites" USING btree ("tutor_id","created_at");--> statement-breakpoint
CREATE INDEX "profile_visits_tutor_idx" ON "profile_visits" USING btree ("tutor_id","visited_at");