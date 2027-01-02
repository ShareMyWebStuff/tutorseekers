import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  time as clockTime,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { checkNames } from "../../lib/admin/check-types";
import { bookingModes } from "../../lib/availability";
import { mediaKinds } from "../../lib/files/rules";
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
    /** The headline others see. New ones wait in `profile_title_changes`. */
    profileTitle: text("profile_title"),
    /** These six are for tutors only. */
    teachesAtHome: boolean("teaches_at_home").notNull().default(false),
    /** One of `travelOptions` in src/lib/profile/schema.ts. */
    travelMiles: smallint("travel_miles").notNull().default(0),
    teachesOnline: boolean("teaches_online").notNull().default(false),
    qualifiedTeacher: boolean("qualified_teacher").notNull().default(false),
    inEducation: boolean("in_education").notNull().default(false),
    hasDegree: boolean("has_degree").notNull().default(false),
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
    /** Correct to about five minutes. Null until they next visit. */
    lastOnlineAt: time("last_online_at"),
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

/** A tutor's new headline, until an admin approves it. */
export const profileTitleChanges = pgTable("profile_title_changes", {
  userId: text("user_id")
    .primaryKey()
    .references(() => profiles.userId, { onDelete: "cascade" }),
  profileTitle: text("profile_title").notNull(),
  /** Why an admin turned it down. Null while it waits. */
  note: text("note"),
  submittedAt: time("submitted_at").notNull().defaultNow(),
});

const aboutText = {
  aboutYou: text("about_you").notNull().default(""),
  /** These two are for tutors only. */
  experience: text("experience").notNull().default(""),
  methods: text("methods").notNull().default(""),
};

/** The words others may see. */
export const profileAbout = pgTable("profile_about", {
  userId: text("user_id")
    .primaryKey()
    .references(() => profiles.userId, { onDelete: "cascade" }),
  ...aboutText,
  updatedAt: time("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** A tutor's new words, until an admin approves them. */
export const profileAboutChanges = pgTable("profile_about_changes", {
  userId: text("user_id")
    .primaryKey()
    .references(() => profiles.userId, { onDelete: "cascade" }),
  ...aboutText,
  /** Why an admin turned each part down. All null while they wait. */
  aboutYouNote: text("about_you_note"),
  experienceNote: text("experience_note"),
  methodsNote: text("methods_note"),
  submittedAt: time("submitted_at").notNull().defaultNow(),
});

/**
 * Photos and videos on profiles. The files are kept elsewhere, and are named
 * after the row (`fileKey()` in src/lib/profile/media.ts).
 */
export const profileMedia = pgTable(
  "profile_media",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    kind: text("kind", { enum: mediaKinds }).notNull(),
    contentType: text("content_type").notNull(),
    /** Null until an admin approves it. */
    approvedAt: time("approved_at"),
    /** Why an admin turned it down. */
    note: text("note"),
    /** The one others see. */
    isActive: boolean("is_active").notNull().default(false),
    submittedAt: time("submitted_at").notNull().defaultNow(),
  },
  (table) => [
    index("profile_media_user_idx").on(table.userId, table.kind),
    uniqueIndex("profile_media_active_idx")
      .on(table.userId, table.kind)
      .where(sql`${table.isActive}`),
    check("profile_media_kind", sql`${table.kind} IN ('photo', 'video')`),
    check(
      "profile_media_active_is_approved",
      sql`NOT ${table.isActive} OR ${table.approvedAt} IS NOT NULL`,
    ),
  ],
);

/**
 * What tutors have studied. The certificates are kept with the photos, named
 * after `file_id`. Saving one again means an admin has to check it again.
 */
export const qualifications = pgTable(
  "qualifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    /** Such as "BSc Mathematics". May be empty. */
    name: text("name").notNull(),
    institute: text("institute").notNull(),
    level: text("level").notNull(),
    year: smallint("year").notNull(),
    /** New each time the file changes. */
    fileId: uuid("file_id").notNull().unique(),
    fileType: text("file_type").notNull(),
    /** Null until an admin approves it. */
    approvedAt: time("approved_at"),
    /** Why an admin turned it down. */
    note: text("note"),
    submittedAt: time("submitted_at").notNull().defaultNow(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (table) => [index("qualifications_user_idx").on(table.userId)],
);

export const qualificationSubjects = pgTable(
  "qualification_subjects",
  {
    qualificationId: uuid("qualification_id")
      .notNull()
      .references(() => qualifications.id, { onDelete: "cascade" }),
    /** The order they were entered in. */
    position: smallint("position").notNull(),
    subject: text("subject").notNull(),
    grade: text("grade").notNull(),
  },
  (table) => [primaryKey({ columns: [table.qualificationId, table.position] })],
);

/**
 * Tutors' DBS certificates: criminal record checks, so only the tutor and
 * admins may ever see them. Others only learn whether a tutor has one that an
 * admin approved and that is still in date (src/lib/profile/dbs.ts).
 */
export const dbsCertificates = pgTable(
  "dbs_certificates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    /** The 12 digits on the certificate. */
    number: text("number").notNull(),
    issuedOn: date("issued_on").notNull(),
    /** Null until an admin approves it. */
    approvedAt: time("approved_at"),
    /** Why an admin turned it down. */
    note: text("note"),
    submittedAt: time("submitted_at").notNull().defaultNow(),
  },
  (table) => [
    index("dbs_certificates_user_idx").on(table.userId),
    check("dbs_certificates_number", sql`${table.number} ~ '^[0-9]{12}$'`),
  ],
);

/** The pages of a DBS certificate. Each file is named after its row. */
export const dbsFiles = pgTable(
  "dbs_files",
  {
    id: uuid("id").primaryKey(),
    certificateId: uuid("certificate_id")
      .notNull()
      .references(() => dbsCertificates.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    contentType: text("content_type").notNull(),
  },
  (table) => [
    uniqueIndex("dbs_files_order_idx").on(table.certificateId, table.position),
  ],
);

/** Who approved or turned down what. Never holds the words or files. */
export const adminChecks = pgTable(
  "admin_checks",
  {
    id: serial("id").primaryKey(),
    /** Whose it was. */
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    adminId: text("admin_id").references(() => user.id, {
      onDelete: "set null",
    }),
    subject: text("subject", { enum: checkNames }).notNull(),
    isApproved: boolean("is_approved").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (table) => [index("admin_checks_user_idx").on(table.userId)],
);

/**
 * When tutors can teach. Dates and times are as on a clock in the UK. Turn them
 * into real moments with the "Europe/London" time zone when booking lessons.
 */
export const tutorAvailability = pgTable(
  "tutor_availability",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    startDate: date("start_date").notNull(),
    /** Null carries on for ever. */
    endDate: date("end_date"),
    /** Sunday is 0. Null is every day from the first date to the last. */
    weekdays: smallint("weekdays").array(),
    startTime: clockTime("start_time").notNull(),
    endTime: clockTime("end_time").notNull(),
    bookingMode: text("booking_mode", { enum: bookingModes }).notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("tutor_availability_user_idx").on(table.userId),
    check(
      "tutor_availability_booking_mode",
      sql`${table.bookingMode} IN ('direct', 'message')`,
    ),
    check(
      "tutor_availability_order",
      sql`${table.endTime} > ${table.startTime} AND ${table.endDate} >= ${table.startDate}`,
    ),
    check(
      "tutor_availability_days",
      sql`${table.weekdays} IS NOT NULL OR ${table.endDate} IS NOT NULL`,
    ),
  ],
);

/** Holidays and illness, for anyone who has lessons. Also in UK time. */
export const timeOff = pgTable(
  "time_off",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { mode: "string" }).notNull(),
    endsAt: timestamp("ends_at", { mode: "string" }).notNull(),
    /** May be about their health. Only for that person. May be empty. */
    note: text("note").notNull(),
  },
  (table) => [
    index("time_off_user_idx").on(table.userId, table.endsAt),
    check("time_off_order", sql`${table.endsAt} > ${table.startsAt}`),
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

/**
 * What a tutor teaches, and their hourly rates in pence. A rate is null when
 * they do not teach that way. Levels can have different rates.
 */
export const profileSubjects = pgTable(
  "profile_subjects",
  {
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id),
    groupCode: text("group_code").notNull(),
    position: smallint("position").notNull(),
    inPersonPence: integer("in_person_pence"),
    onlinePence: integer("online_pence"),
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.subjectId, table.groupCode, table.position],
    }),
    foreignKey({
      name: "profile_subjects_level_fk",
      columns: [table.groupCode, table.position],
      foreignColumns: [subjectLevels.groupCode, subjectLevels.position],
    }),
    // For finding the tutors of a subject.
    index("profile_subjects_search_idx").on(
      table.subjectId,
      table.groupCode,
      table.position,
    ),
    check(
      "profile_subjects_has_rate",
      // A plain comparison with null would let a row with no rates through.
      sql`coalesce(${table.inPersonPence}, 0) > 0 OR coalesce(${table.onlinePence}, 0) > 0`,
    ),
  ],
);

export const languages = pgTable("languages", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().unique(),
});

/** How well someone speaks or writes a language, from least to most. */
export const languageLevels = pgTable("language_levels", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const profileLanguages = pgTable(
  "profile_languages",
  {
    userId: text("user_id")
      .notNull()
      .references(() => profiles.userId, { onDelete: "cascade" }),
    languageId: integer("language_id")
      .notNull()
      .references(() => languages.id),
    isNative: boolean("is_native").notNull(),
    spokenLevelId: integer("spoken_level_id")
      .notNull()
      .references(() => languageLevels.id),
    writtenLevelId: integer("written_level_id")
      .notNull()
      .references(() => languageLevels.id),
  },
  (table) => [primaryKey({ columns: [table.userId, table.languageId] })],
);

/**
 * Who has looked at which tutor's page, and when they last did. Only kept for
 * tutors' pages (src/lib/profile/visits.ts).
 */
export const profileVisits = pgTable(
  "profile_visits",
  {
    visitorId: text("visitor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    visitedAt: time("visited_at").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.visitorId, table.tutorId] }),
    index("profile_visits_tutor_idx").on(table.tutorId, table.visitedAt),
    check(
      "profile_visits_not_own",
      sql`${table.visitorId} <> ${table.tutorId}`,
    ),
  ],
);

/** The tutors people have saved for later. */
export const favourites = pgTable(
  "favourites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.tutorId] }),
    index("favourites_tutor_idx").on(table.tutorId, table.createdAt),
    check("favourites_not_own", sql`${table.userId} <> ${table.tutorId}`),
  ],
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

/** Between two people. A new message to a tutor starts a new one. */
export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    starterId: text("starter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    recipientId: text("recipient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("conversations_starter_idx").on(table.starterId),
    index("conversations_recipient_idx").on(table.recipientId),
    check(
      "conversations_two_people",
      sql`${table.starterId} <> ${table.recipientId}`,
    ),
  ],
);

/** Each person deletes their own copy. The row goes once both have. */
export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    recipientId: text("recipient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
    /** When the recipient had it on their screen. */
    readAt: time("read_at"),
    deletedBySender: boolean("deleted_by_sender").notNull().default(false),
    deletedByRecipient: boolean("deleted_by_recipient")
      .notNull()
      .default(false),
  },
  (table) => [
    index("messages_conversation_idx").on(table.conversationId, table.id),
    index("messages_sender_idx").on(table.senderId),
    index("messages_recipient_idx").on(table.recipientId),
  ],
);

/** Counts requests to our own endpoints. Better Auth has its own table. */
export const requestLimits = pgTable("request_limits", {
  key: text("key").primaryKey(),
  windowStart: time("window_start").notNull(),
  count: integer("count").notNull(),
});
