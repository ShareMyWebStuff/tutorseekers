CREATE TABLE "geo_imports" (
	"id" serial PRIMARY KEY NOT NULL,
	"country_code" char(2) NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"places_count" integer,
	"postcodes_count" integer,
	"districts_count" integer,
	"status" text NOT NULL,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "places" (
	"geoname_id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"label" text NOT NULL,
	"ascii_name" text NOT NULL,
	"country_code" char(2) NOT NULL,
	"admin1_name" text,
	"admin2_name" text,
	"feature_code" text NOT NULL,
	"population" integer DEFAULT 0 NOT NULL,
	"location" geography(Point, 4326) NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "postcode_districts" (
	"country_code" char(2) NOT NULL,
	"code" text NOT NULL,
	"place_name" text,
	"location" geography(Point, 4326) NOT NULL,
	CONSTRAINT "postcode_districts_country_code_code_pk" PRIMARY KEY("country_code","code")
);
--> statement-breakpoint
CREATE TABLE "postcodes" (
	"country_code" char(2) NOT NULL,
	"code" text NOT NULL,
	"display_code" text NOT NULL,
	"place_name" text,
	"location" geography(Point, 4326) NOT NULL,
	CONSTRAINT "postcodes_country_code_code_pk" PRIMARY KEY("country_code","code")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"title" text,
	"gender" text,
	"preferred_name" text NOT NULL,
	"first_name" text,
	"last_name" text,
	"address_line_1" text,
	"address_line_2" text,
	"town" text NOT NULL,
	"county" text,
	"postcode" text NOT NULL,
	"country_code" char(2) NOT NULL,
	"phone" text,
	"mobile" text,
	"place_id" integer,
	"location" geography(Point, 4326),
	"safeguarding_confirmed_at" timestamp with time zone NOT NULL,
	"over_18_confirmed_at" timestamp with time zone NOT NULL,
	"only_account_confirmed_at" timestamp with time zone NOT NULL,
	"terms_confirmed_at" timestamp with time zone NOT NULL,
	"right_to_work_confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "request_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subject_levels" (
	"group_code" text NOT NULL,
	"position" smallint NOT NULL,
	"group_name" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "subject_levels_group_code_position_pk" PRIMARY KEY("group_code","position")
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "subjects_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_place_id_places_geoname_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("geoname_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "places_location_idx" ON "places" USING gist ("location");--> statement-breakpoint
CREATE INDEX "places_name_idx" ON "places" USING btree ("country_code",lower("ascii_name") text_pattern_ops);--> statement-breakpoint
CREATE INDEX "postcode_districts_location_idx" ON "postcode_districts" USING gist ("location");--> statement-breakpoint
CREATE INDEX "postcodes_location_idx" ON "postcodes" USING gist ("location");--> statement-breakpoint
CREATE INDEX "postcodes_code_prefix_idx" ON "postcodes" USING btree ("code" text_pattern_ops);--> statement-breakpoint
CREATE INDEX "profiles_place_idx" ON "profiles" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "profiles_location_idx" ON "profiles" USING gist ("location");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");