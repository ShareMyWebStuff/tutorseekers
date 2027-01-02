import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { recordOnline } from "@/lib/profile/last-online";
import { isRole, type Role } from "@/lib/roles";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

/** Reads the session from the database, so bans and role changes apply at once. */
export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !session.user.emailVerified) return null;
  const { id, name, email, role } = session.user;
  if (!isRole(role)) return null;
  after(() => recordOnline(id));
  return { id, name, email, role };
});

/** Where people land when they sign in. `/member` leads here too. */
export const activityCenterPath = (userId: string) =>
  `/member/${userId}/activity-center` as const;

/** The pages that edit a part of the profile. */
export type ProfileSection =
  | "about"
  | "overview"
  | "subjects"
  | "languages"
  | "photos"
  | "photos/add"
  | "videos"
  | "videos/add"
  | "availability"
  | "holidays-illness"
  | "tips"
  | "guide"
  | "qualifications"
  | `qualifications/${string}`;

/** Someone's own profile, or one of the pages that edit it. */
export const profilePath = (userId: string, section?: ProfileSection) =>
  `/member/${userId}/profile${section ? (`/${section}` as const) : ""}` as const;

/** Where tutors prove who they are. */
export type VerificationSection = "dbs" | "dbs/add";
export const verificationPath = (
  userId: string,
  section?: VerificationSection,
) =>
  `/member/${userId}/verification${section ? (`/${section}` as const) : ""}` as const;

/** Who has looked at a tutor, or the tutors a family has looked at. */
export const profileVisitsPath = (userId: string) =>
  `/member/${userId}/profile-visits` as const;

/** The tutors a family has saved, or who has saved a tutor. */
export const favouritesPath = (userId: string) =>
  `/member/${userId}/favourites` as const;

/** Where tutors change their name, contact details and address. */
export const personalInfoPath = (userId: string) =>
  `/member/${userId}/personal-info` as const;

/** What other people see. */
export const publicProfilePath = (userId: string) =>
  `/members/${userId}` as const;

/** For pages: sends signed-out visitors to sign in. */
export async function requireUser(returnTo: ReturnPath): Promise<CurrentUser> {
  return (await currentUser()) ?? redirect(`/sign-in?next=${returnTo}`);
}

/** For profile pages: people only ever see their own. */
export async function requireProfileOwner(
  userId: string,
  section?: ProfileSection,
): Promise<CurrentUser> {
  const user = await requireUser("/member/profile");
  if (userId !== user.id) redirect(profilePath(user.id, section));
  return user;
}

/** For the parts of the profile that only tutors have. */
export async function requireTutor(
  userId: string,
  section: ProfileSection,
): Promise<CurrentUser> {
  const user = await requireProfileOwner(userId, section);
  if (user.role !== "tutor") redirect(profilePath(user.id));
  return user;
}

/** For the pages where tutors prove who they are. */
export async function requireVerification(
  userId: string,
  section?: VerificationSection,
): Promise<CurrentUser> {
  const user = await requireUser("/member");
  if (user.role !== "tutor") redirect(activityCenterPath(user.id));
  if (userId !== user.id) redirect(verificationPath(user.id, section));
  return user;
}

/** For the page where tutors change their personal details. */
export async function requirePersonalInfo(
  userId: string,
): Promise<CurrentUser> {
  const user = await requireUser("/member");
  if (user.role !== "tutor") redirect(activityCenterPath(user.id));
  if (userId !== user.id) redirect(personalInfoPath(user.id));
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/member");
  if (user.role !== "admin") redirect(activityCenterPath(user.id));
  return user;
}

export const returnPaths = [
  "/member",
  "/member/profile",
  "/member/messages",
  "/member/reset-password",
  "/member/change-email",
  "/dashboard",
  "/places",
] as const;
export type ReturnPath = (typeof returnPaths)[number];

/** Only known pages, so a link cannot send people to another site. */
export function safeReturnPath(value: unknown): ReturnPath {
  return returnPaths.find((path) => path === value) ?? "/member";
}
