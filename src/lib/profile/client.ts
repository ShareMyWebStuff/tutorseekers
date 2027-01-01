/** Saves part of your own profile. Answers with a message if it did not work. */
export async function saveProfile(
  part:
    | "about"
    | "overview"
    | "subjects"
    | "subjects/remove"
    | "languages"
    | "languages/remove"
    | "media/active"
    | "media/remove"
    | "qualifications/remove"
    | "availability"
    | "availability/remove"
    | "time-off"
    | "time-off/remove",
  values: object,
): Promise<string | null> {
  try {
    const response = await fetch(`/api/profile/${part}`, {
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
