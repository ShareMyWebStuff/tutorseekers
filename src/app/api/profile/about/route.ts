import { problem, readBody } from "@/lib/api";
import { saveAbout } from "@/lib/profile/save";
import { plainAboutSchema, tutorAboutSchema } from "@/lib/profile/schema";
import { currentUser } from "@/lib/session";

/** Room for three full answers, even if every character needs escaping. */
const MAX_BODY = 40_000;

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const input =
    user.role === "tutor"
      ? await readBody(request, tutorAboutSchema, MAX_BODY)
      : await readBody(request, plainAboutSchema, MAX_BODY);
  if (!input) return problem(400, "Please check your details and try again.");
  try {
    await saveAbout(user, input);
  } catch (error) {
    // Database errors can repeat what was entered, so only log their type.
    console.error("Profile not saved:", error instanceof Error && error.name);
    return problem(500, "Something went wrong. Please try again.");
  }
  return Response.json({ ok: true });
}
