import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { notificationKinds } from "../../lib/notification-types";
import { geographyPoint } from "../geography";
import { user } from "./auth";

const time = (name: string) => timestamp(name, { withTimezone: true });

/** Towns and villages from GeoNames. Rows are never deleted or renumbered. */
export const places = pgTable(
  "places",
  {
    geonameId: integer("geoname_id").primaryKey(),
    name: text("name").notNull(),
    /** The name with a region added when several places share it. */
    label: text("label").notNull(),
    asciiName: text("ascii_name").notNull(),
    countryCode: char("country_code", { length: 2 }).notNull(),
    admin1Name: text("admin1_name"),
    /** The county, or the nearest thing to one. */
    admin2Name: text("admin2_name"),
    featureCode: text("feature_code").notNull(),
    population: integer("population").notNull().default(0),
    location: geographyPoint("location").notNull(),
    active: boolean("active").notNull().default(true),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("places_location_idx").using("gist", table.location),
    index("places_name_idx").on(
      table.countryCode,
      sql`lower(${table.asciiName}) text_pattern_ops`,
    ),
  ],
);

/** Private details. Other users may only ever see the place. */
export const profiles = pgTable(
  "profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title"),
    gender: text("gender"),
    preferredName: text("preferred_name").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    addressLine1: text("address_line_1"),
    addressLine2: text("address_line_2"),
    town: text("town").notNull(),
    county: text("county"),
    postcode: text("postcode").notNull(),
    countryCode: char("country_code", { length: 2 }).notNull(),
    phone: text("phone"),
    mobile: text("mobile"),
    /** Null when the town was typed in because the lookup failed. */
    placeId: integer("place_id").references(() => places.geonameId),
    /** The position of the postcode. */
    location: geographyPoint("location"),
    safeguardingConfirmedAt: time("safeguarding_confirmed_at").notNull(),
    over18ConfirmedAt: time("over_18_confirmed_at").notNull(),
    onlyAccountConfirmedAt: time("only_account_confirmed_at").notNull(),
    termsConfirmedAt: time("terms_confirmed_at").notNull(),
    /** Tutors only. */
    rightToWorkConfirmedAt: time("right_to_work_confirmed_at"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("profiles_place_idx").on(table.placeId),
    index("profiles_location_idx").using("gist", table.location),
  ],
);

export const postcodes = pgTable(
  "postcodes",
  {
    countryCode: char("country_code", { length: 2 }).notNull(),
    /** Uppercase with no spaces, such as M202RN. */
    code: text("code").notNull(),
    /** As people write it, such as M20 2RN. */
    displayCode: text("display_code").notNull(),
    placeName: text("place_name"),
    location: geographyPoint("location").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.countryCode, table.code] }),
    index("postcodes_location_idx").using("gist", table.location),
    index("postcodes_code_prefix_idx").on(sql`${table.code} text_pattern_ops`),
  ],
);

export const postcodeDistricts = pgTable(
  "postcode_districts",
  {
    countryCode: char("country_code", { length: 2 }).notNull(),
    code: text("code").notNull(),
    placeName: text("place_name"),
    location: geographyPoint("location").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.countryCode, table.code] }),
    index("postcode_districts_location_idx").using("gist", table.location),
  ],
);

export const geoImports = pgTable("geo_imports", {
  id: serial("id").primaryKey(),
  countryCode: char("country_code", { length: 2 }).notNull(),
  startedAt: time("started_at").notNull().defaultNow(),
  finishedAt: time("finished_at"),
  placesCount: integer("places_count"),
  postcodesCount: integer("postcodes_count"),
  districtsCount: integer("districts_count"),
  status: text("status", {
    enum: ["running", "succeeded", "failed"],
  }).notNull(),
  error: text("error"),
});

export const subjects = pgTable("subjects", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().unique(),
});

/** Levels come in groups: academic levels, music grades and so on. */
export const subjectLevels = pgTable(
  "subject_levels",
  {
    groupCode: text("group_code").notNull(),
    position: smallint("position").notNull(),
    groupName: text("group_name").notNull(),
    name: text("name").notNull(),
  },
  (table) => [primaryKey({ columns: [table.groupCode, table.position] })],
);

/** Which groups of levels each subject is taught at. */
export const subjectLevelGroups = pgTable(
  "subject_level_groups",
  {
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id),
    /** Matches `subject_levels.group_code`. The seed checks that it exists. */
    groupCode: text("group_code").notNull(),
  },
  (table) => [primaryKey({ columns: [table.subjectId, table.groupCode] })],
);

/** What the header icons show. Saved, so people who are away see them later. */
export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Which icon it belongs to. */
    kind: text("kind", { enum: notificationKinds }).notNull(),
    title: text("title").notNull(),
    body: text("body"),
    /** A page on this site, starting with a slash. */
    href: text("href"),
    createdAt: time("created_at").notNull().defaultNow(),
    readAt: time("read_at"),
  },
  (table) => [
    index("notifications_unread_idx")
      .on(table.userId, table.kind, table.id)
      .where(sql`${table.readAt} IS NULL`),
  ],
);

/** Counts requests to our own endpoints. Better Auth has its own table. */
export const requestLimits = pgTable("request_limits", {
  key: text("key").primaryKey(),
  windowStart: time("window_start").notNull(),
  count: integer("count").notNull(),
});
