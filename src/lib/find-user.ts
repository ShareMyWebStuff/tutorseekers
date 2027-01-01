import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";

/**
 * Finds an account by its address, for scripts. Keep this free of the login and
 * email code: the deployed site has no packages for running those in a script.
 */
export async function findUserByEmail(email: string) {
  const [row] = await db
    .select()
    .from(user)
    .where(eq(user.email, email.trim().toLowerCase()));
  return row ?? null;
}
