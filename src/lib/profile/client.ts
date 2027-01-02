import type { Decision } from "@/lib/admin/check-types";
import type { FavouriteInput } from "./schema";

/** Saves part of your own profile. Answers with a message if it did not work. */
export async function saveProfile(
  part:
    | "about"
    | "overview"
    | "personal-info"
    | "subjects"
    | "subjects/remove"
    | "languages"
    | "languages/remove"
    | "media/active"
    | "media/remove"
    | "qualifications/remove"
    | "dbs/remove"
    | "availability"
    | "availability/remove"
    | "time-off"
    | "time-off/remove",
  values: object,
): Promise<string | null> {
  return send(`/api/profile/${part}`, values);
}

/** Saves a tutor for later, or stops saving them. */
export const saveFavourite = (values: FavouriteInput) =>
  send("/api/favourites", values);

/** Approves something, or sends it back. */
export const sendDecision = (decision: Decision) =>
  send("/api/admin/verify", decision);

async function send(url: string, values: object): Promise<string | null> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(values),
      signal: AbortSignal.timeout(15_000),
    });
    return response.ok ? null : (await response.json()).message;
  } catch {
    return "Unable to save your changes right now. Please try again.";
  }
}
