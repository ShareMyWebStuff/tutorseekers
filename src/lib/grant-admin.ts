import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { findUserByEmail } from "@/lib/sign-up/create-account";

/** The only way to make an admin. The account must exist and be verified. */
export async function grantAdmin(email: string): Promise<void> {
  const found = await findUserByEmail(email);
  if (!found) throw new Error("No account uses that email address");
  if (!found.emailVerified) {
    throw new Error("That account has not verified its email address");
  }
  await db
    .update(user)
    .set({ role: "admin" })
    .where(and(eq(user.id, found.id), eq(user.emailVerified, true)));
}
