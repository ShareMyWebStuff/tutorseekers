import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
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
  return isRole(role) ? { id, name, email, role } : null;
});

/** Where people land when they sign in. `/member` leads here too. */
export const activityCenterPath = (userId: string) =>
  `/member/${userId}/activity-center` as const;

/** For pages: sends signed-out visitors to sign in. */
export async function requireUser(returnTo: ReturnPath): Promise<CurrentUser> {
  return (await currentUser()) ?? redirect(`/sign-in?next=${returnTo}`);
}

export const returnPaths = ["/member", "/dashboard", "/places"] as const;
export type ReturnPath = (typeof returnPaths)[number];

/** Only known pages, so a link cannot send people to another site. */
export function safeReturnPath(value: unknown): ReturnPath {
  return returnPaths.find((path) => path === value) ?? "/member";
}
