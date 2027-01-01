import "server-only";
import { ukToday } from "@/lib/availability";
import type { MediaKind } from "@/lib/files/rules";
import { profilePath } from "@/lib/session";
import { getAvailability } from "./availability";
import { getOwnDbs, hasValidDbs } from "./dbs";
import { getOwnMedia } from "./media";
import { getOwnQualifications } from "./qualifications";
import { getOwnProfile } from "./read";
import { getKnownLanguages, getTaughtSubjects } from "./teaching";

/** They only count once an admin has approved one. */
export type MediaProgress = "none" | "waiting" | "approved";

/** Everything a tutor has entered, and how complete it is. */
export async function getTutorParts(id: string) {
  const [
    profile,
    files,
    subjects,
    languages,
    qualifications,
    availability,
    dbs,
  ] = await Promise.all([
    getOwnProfile(id),
    getOwnMedia(id),
    getTaughtSubjects(id),
    getKnownLanguages(id),
    getOwnQualifications(id),
    getAvailability(id),
    getOwnDbs(id),
  ]);
  const mediaProgress = (kind: MediaKind): MediaProgress => {
    const statuses = files
      .filter((file) => file.kind === kind)
      .map(({ status }) => status);
    if (statuses.includes("verified")) return "approved";
    return statuses.includes("pending") ? "waiting" : "none";
  };
  return {
    subjects,
    languages,
    qualifications,
    availability,
    dbs: { hasAny: dbs.length > 0, isVerified: hasValidDbs(dbs) },
    progress: {
      photo: mediaProgress("photo"),
      video: mediaProgress("video"),
      hasAbout: Boolean(profile.about.text.aboutYou),
      hasSubjects: subjects.length > 0,
      hasLanguages: languages.length > 0,
      hasQualifications: qualifications.length > 0,
      hasAvailability: availability.some(
        ({ endDate }) => !endDate || endDate >= ukToday(),
      ),
    },
  };
}
export type TutorProgress = Awaited<
  ReturnType<typeof getTutorParts>
>["progress"];

/** The pages that edit each part, and the one that helps with them. */
export const tutorLinks = (id: string) => ({
  about: profilePath(id, "about"),
  overview: profilePath(id, "overview"),
  subjects: profilePath(id, "subjects"),
  languages: profilePath(id, "languages"),
  photos: profilePath(id, "photos"),
  videos: profilePath(id, "videos"),
  qualifications: profilePath(id, "qualifications"),
  availability: profilePath(id, "availability"),
  tips: profilePath(id, "tips"),
});
export type TutorLinks = ReturnType<typeof tutorLinks>;
