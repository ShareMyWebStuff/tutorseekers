import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  profileAbout,
  profileAboutChanges,
  profiles,
  profileTitleChanges,
} from "@/db/schema";
import type { AboutField, AboutText } from "./schema";

/** "rejected" means an admin has asked for changes. */
export type ReviewStatus = "empty" | "verified" | "pending" | "rejected";

const noText: AboutText = { aboutYou: "", experience: "", methods: "" };

/**
 * Someone's own profile, with their newest words even if nobody has approved
 * them yet. It holds private details, so never use it to show someone else's.
 */
export async function getOwnProfile(userId: string) {
  const [row] = await db
    .select({
      profile: profiles,
      titleChange: profileTitleChanges,
      about: profileAbout,
      aboutChange: profileAboutChanges,
    })
    .from(profiles)
    .leftJoin(profileTitleChanges, eq(profileTitleChanges.userId, userId))
    .leftJoin(profileAbout, eq(profileAbout.userId, userId))
    .leftJoin(profileAboutChanges, eq(profileAboutChanges.userId, userId))
    .where(eq(profiles.userId, userId));
  if (!row) throw new Error("This account has no profile");
  const { profile, titleChange, about, aboutChange } = row;

  const title = titleChange?.profileTitle ?? profile.profileTitle ?? "";
  const { aboutYou, experience, methods } = aboutChange ?? about ?? noText;
  const notes: Record<AboutField, string | null> = {
    aboutYou: aboutChange?.aboutYouNote ?? null,
    experience: aboutChange?.experienceNote ?? null,
    methods: aboutChange?.methodsNote ?? null,
  };
  return {
    ...profile,
    /** Such as "Mrs". Below, `title` is the profile's headline. */
    honorific: profile.title,
    title: {
      text: title,
      note: titleChange?.note ?? null,
      status: statusOf(title, titleChange, titleChange?.note),
    },
    about: {
      text: { aboutYou, experience, methods },
      notes,
      status: statusOf(
        aboutYou || experience || methods,
        aboutChange,
        notes.aboutYou || notes.experience || notes.methods,
      ),
    },
  };
}

export type OwnProfile = Awaited<ReturnType<typeof getOwnProfile>>;

function statusOf(
  words: string,
  change: object | null,
  note: string | null | undefined,
): ReviewStatus {
  if (!words) return "empty";
  if (!change) return "verified";
  return note ? "rejected" : "pending";
}
