import { eq, or, and } from "drizzle-orm";
import { db } from "@/db";
import { account, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { createGoogleAccount } from "@/lib/sign-up/create-account";
import type { SignUpDetails } from "@/lib/sign-up/schema";
import type { GoogleIdentity } from "./provider";

export type Entry =
  /** `cookies` hold the new session. */
  | { status: "signed-in"; cookies: string[] }
  /** They need to fill in the sign-up form first. */
  | { status: "no-account" }
  /** The address has an account whose owner has not verified it. */
  | { status: "not-linked" }
  | { status: "suspended" };

/**
 * Signs in the person Google has identified. With `details`, makes their
 * account first if they have none.
 */
export async function enterWithGoogle(
  identity: GoogleIdentity,
  headers: Headers,
  details?: SignUpDetails,
): Promise<Entry> {
  if (!(await hasAccount(identity))) {
    if (!details) return { status: "no-account" };
    await createGoogleAccount(details, identity);
  }
  // Better Auth checks the token again, links a verified account with the same
  // address, and refuses anyone suspended.
  const response = await auth.api.signInSocial({
    body: { provider: "google", idToken: { token: identity.idToken } },
    headers,
    asResponse: true,
  });
  if (response.ok) {
    return { status: "signed-in", cookies: response.headers.getSetCookie() };
  }
  const { code } = (await response.json()) as { code?: string };
  if (code === "BANNED_USER") return { status: "suspended" };
  if (code === "OAUTH_LINK_ERROR") return { status: "not-linked" };
  throw new Error("Google sign-in was refused");
}

async function hasAccount({ accountId, email }: GoogleIdentity) {
  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .leftJoin(account, eq(account.userId, user.id))
    .where(
      or(
        eq(user.email, email),
        and(eq(account.providerId, "google"), eq(account.accountId, accountId)),
      ),
    )
    .limit(1);
  return Boolean(row);
}
