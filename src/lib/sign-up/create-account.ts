import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { account, profiles, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { findOfferedPlace, findPostcode } from "@/lib/geography/nearby";
import type { SignUpInput } from "./schema";

/** The chosen town is not one we offered for that postcode. */
export class PlaceNotOfferedError extends Error {}

/** Where the link in the first email leads once it has been checked. */
export const VERIFIED_PAGE = "/verify-email?status=verified";

/**
 * Saves the login and profile together, or neither, then sends the
 * verification email. If the address already has an account it does nothing and
 * says nothing, so nobody can use sign-up to find out who has one.
 */
export async function createAccount(input: SignUpInput): Promise<void> {
  const place = await resolvePlace(input);
  const { password } = await auth.$context;
  // Always done, so a known address does not answer faster.
  const passwordHash = await password.hash(input.password);

  const created = await db.transaction(async (tx) => {
    const id = randomUUID();
    const now = new Date();
    const inserted = await tx
      .insert(user)
      .values({
        id,
        name: input.preferredName,
        email: input.email,
        emailVerified: false,
        role: input.accountType,
      })
      .onConflictDoNothing({ target: user.email })
      .returning({ id: user.id });
    if (inserted.length === 0) return false;

    await tx.insert(account).values({
      id: randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: passwordHash,
      updatedAt: now,
    });
    await tx.insert(profiles).values({
      userId: id,
      preferredName: input.preferredName,
      postcode: input.postcode,
      countryCode: "GB",
      ...place,
      safeguardingConfirmedAt: now,
      over18ConfirmedAt: now,
      onlyAccountConfirmedAt: now,
      termsConfirmedAt: now,
      ...(input.accountType === "tutor" && {
        title: input.title,
        gender: input.gender,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone || null,
        mobile: input.mobile || null,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 || null,
        county: input.county,
        countryCode: input.countryCode,
        rightToWorkConfirmedAt: now,
      }),
    });
    return true;
  });

  // Not awaited: the wait would show that the address was new.
  if (created) {
    auth.api
      .sendVerificationEmail({
        body: { email: input.email, callbackURL: VERIFIED_PAGE },
      })
      .catch(() => console.error("The verification email was not sent"));
  }
}

/** Works the position out again here: the browser is never trusted with it. */
async function resolvePlace(input: SignUpInput) {
  const typed = { town: input.town, placeId: null };
  let found;
  try {
    found = await findPostcode(input.postcode);
  } catch {
    // The lookup being down must not stop someone who typed their town.
    if (input.placeId === null) return { ...typed, location: null };
    throw new Error("The postcode lookup failed");
  }
  const location = found.status === "found" ? found.location : null;
  if (input.placeId === null) return { ...typed, location };

  const place = location && (await findOfferedPlace(input.placeId, location));
  if (!place) throw new PlaceNotOfferedError();
  return { town: place.name, placeId: place.geonameId, location };
}

/** Used by tests and scripts to find an account by its address. */
export async function findUserByEmail(email: string) {
  const [row] = await db
    .select()
    .from(user)
    .where(eq(user.email, email.trim().toLowerCase()));
  return row ?? null;
}
