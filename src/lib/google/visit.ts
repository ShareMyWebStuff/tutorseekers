import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, like, lt } from "drizzle-orm";
import type { NextResponse } from "next/server";
import { db } from "@/db";
import { verification } from "@/db/schema";
import { appUrl } from "@/lib/env";
import type { ReturnPath } from "@/lib/session";
import type { SignUpDetails } from "@/lib/sign-up/schema";
import type { GoogleIdentity } from "./provider";

/**
 * What we remember while someone is away at Google, or is filling in the
 * sign-up form afterwards. It holds personal details, so it stays in the
 * database and the browser only gets a random cookie that points to it.
 */
export type Visit = {
  /** Where to go once signed in. */
  next: ReturnPath;
  /** Checked when Google sends them back, then removed. */
  request?: { state: string; codeVerifier: string };
  /** The sign-up form, if they came from its last step. */
  details?: SignUpDetails;
  /** Who they are, if they have no account yet. */
  identity?: GoogleIdentity;
};

export const VISIT_COOKIE = "tutorseekers.google";
const MINUTES = 30;
const PREFIX = "google:";

export const randomToken = () => randomBytes(32).toString("base64url");

/** Hashed, so the database alone cannot be used to take over a visit. */
const identifier = (token: string) =>
  PREFIX + createHash("sha256").update(token).digest("hex");

export async function createVisit(visit: Visit): Promise<string> {
  const now = new Date();
  await db
    .delete(verification)
    .where(
      and(
        like(verification.identifier, `${PREFIX}%`),
        lt(verification.expiresAt, now),
      ),
    );
  const token = randomToken();
  await db.insert(verification).values({
    id: randomToken(),
    identifier: identifier(token),
    value: JSON.stringify(visit),
    expiresAt: new Date(now.getTime() + MINUTES * 60_000),
  });
  return token;
}

export async function findVisit(token?: string): Promise<Visit | null> {
  if (!token) return null;
  const [row] = await db
    .select({ value: verification.value })
    .from(verification)
    .where(
      and(
        eq(verification.identifier, identifier(token)),
        gt(verification.expiresAt, new Date()),
      ),
    );
  return row ? (JSON.parse(row.value) as Visit) : null;
}

export async function updateVisit(token: string, visit: Visit): Promise<void> {
  await db
    .update(verification)
    .set({ value: JSON.stringify(visit) })
    .where(eq(verification.identifier, identifier(token)));
}

export async function endVisit(
  token: string,
  response: NextResponse,
): Promise<void> {
  await db
    .delete(verification)
    .where(eq(verification.identifier, identifier(token)));
  setVisitCookie(response, "", 0);
}

export function setVisitCookie(
  response: NextResponse,
  token: string,
  maxAge = MINUTES * 60,
): void {
  response.cookies.set(VISIT_COOKIE, token, {
    httpOnly: true,
    // "lax" still sends it when Google sends the person back.
    sameSite: "lax",
    secure: appUrl().startsWith("https://"),
    path: "/",
    maxAge,
  });
}
