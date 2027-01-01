import "server-only";
import { and, eq, inArray, not, sql } from "drizzle-orm";
import { db } from "@/db";
import { profileAbout, profileMedia, profiles, user } from "@/db/schema";
import { weekOf, type AvailabilityDay } from "@/lib/availability";
import { lessonRoles, type Role } from "@/lib/roles";
import type { CurrentUser } from "@/lib/session";
import { getAvailability, getTimeOff } from "./availability";
import { getOwnDbs, hasValidDbs } from "./dbs";
import { mediaUrl } from "./media";
import { getOwnQualifications } from "./qualifications";
import { getKnownLanguages, getTaughtSubjects } from "./teaching";

/**
 * What people may see of each other. Only pick details here that anyone may
 * know: never a full name, postcode, address, note or certificate.
 */

export type Viewer = Pick<CurrentUser, "id" | "role"> | null;

/** Anyone can see tutors. Only tutors and admins can see families. */
const maySee = (viewer: Viewer, owner: { id: string; role: string | null }) =>
  owner.role === "tutor" ||
  viewer?.id === owner.id ||
  viewer?.role === "tutor" ||
  viewer?.role === "admin";

/** Leaves out admins, banned people and anyone who never verified their email. */
const isShown = and(
  eq(user.emailVerified, true),
  not(sql`coalesce(${user.banned}, false)`),
  inArray(user.role, [...lessonRoles]),
);

/** Null if there is nobody with this ID that the viewer may see. */
export async function getPublicProfile(viewer: Viewer, userId: string) {
  const [row] = await db
    .select({
      id: user.id,
      role: sql<Role>`${user.role}`,
      preferredName: profiles.preferredName,
      town: profiles.town,
      // New words wait elsewhere until an admin approves them.
      title: profiles.profileTitle,
      aboutYou: profileAbout.aboutYou,
      experience: profileAbout.experience,
      methods: profileAbout.methods,
      teachesAtHome: profiles.teachesAtHome,
      travelMiles: profiles.travelMiles,
      teachesOnline: profiles.teachesOnline,
      qualifiedTeacher: profiles.qualifiedTeacher,
      inEducation: profiles.inEducation,
      hasDegree: profiles.hasDegree,
      createdAt: profiles.createdAt,
      lastOnlineAt: profiles.lastOnlineAt,
    })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.userId))
    .leftJoin(profileAbout, eq(profileAbout.userId, profiles.userId))
    .where(and(eq(profiles.userId, userId), isShown));
  if (!row || !maySee(viewer, row)) return null;

  const active = await db
    .select({ id: profileMedia.id, kind: profileMedia.kind })
    .from(profileMedia)
    .where(and(eq(profileMedia.userId, userId), profileMedia.isActive));
  const urlOf = (wanted: "photo" | "video") => {
    const found = active.find(({ kind }) => kind === wanted);
    return found ? mediaUrl(found.id) : null;
  };
  const { aboutYou, experience, methods, lastOnlineAt, ...profile } = row;
  return {
    ...profile,
    about: {
      aboutYou: aboutYou ?? "",
      experience: experience ?? "",
      methods: methods ?? "",
    },
    lastOnlineAt: lastOnlineAt ?? row.createdAt,
    photoUrl: urlOf("photo"),
    videoUrl: urlOf("video"),
  };
}
export type PublicProfile = NonNullable<
  Awaited<ReturnType<typeof getPublicProfile>>
>;

/** What else a tutor's page shows, with one week from a Monday. */
export async function getPublicTeaching(tutorId: string, monday: string) {
  const [subjects, languages, qualifications, availability, timeOff, dbs] =
    await Promise.all([
      getTaughtSubjects(tutorId),
      getKnownLanguages(tutorId),
      getOwnQualifications(tutorId),
      getAvailability(tutorId),
      getTimeOff(tutorId),
      getOwnDbs(tutorId),
    ]);
  const week: AvailabilityDay[] = weekOf(monday, availability, timeOff);
  return {
    subjects,
    languages,
    week,
    // Nothing else about a DBS certificate may be shown.
    isDbsVerified: hasValidDbs(dbs),
    qualifications: qualifications
      .filter(({ status }) => status === "verified")
      .map(({ id, name, institute, level, year, subjects }) => ({
        id,
        name,
        institute,
        level,
        year,
        subjects,
      })),
  };
}
export type PublicTeaching = Awaited<ReturnType<typeof getPublicTeaching>>;

/** One photo or video: their own, or one shown to them. Admins check them all. */
export async function findVisibleMedia(viewer: Viewer, id: string) {
  const [row] = await db
    .select({
      media: profileMedia,
      role: user.role,
      isShown: sql<boolean>`${isShown}`,
    })
    .from(profileMedia)
    .innerJoin(user, eq(user.id, profileMedia.userId))
    .where(eq(profileMedia.id, id));
  if (!row) return null;
  const { media, role } = row;
  const isVisible =
    viewer?.id === media.userId ||
    viewer?.role === "admin" ||
    (media.isActive &&
      row.isShown &&
      maySee(viewer, { id: media.userId, role }));
  return isVisible ? media : null;
}
