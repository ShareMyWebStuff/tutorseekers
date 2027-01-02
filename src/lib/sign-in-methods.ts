import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { account } from "@/db/schema";

export type SignInMethods = {
  hasPassword: boolean;
  /** Their email address is the one Google gave us. */
  createdWithGoogle: boolean;
};

/** Which account settings someone can change depends on how they sign in. */
export async function getSignInMethods(userId: string): Promise<SignInMethods> {
  const accounts = await db
    .select({ providerId: account.providerId, password: account.password })
    .from(account)
    .where(eq(account.userId, userId))
    .orderBy(asc(account.createdAt), asc(account.id));
  return {
    hasPassword: accounts.some(
      ({ providerId, password }) => providerId === "credential" && password,
    ),
    createdWithGoogle: accounts[0]?.providerId === "google",
  };
}
