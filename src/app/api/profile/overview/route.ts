import { problem, readBody } from "@/lib/api";
import { PlaceNotOfferedError } from "@/lib/geography/resolve-place";
import { savePlainOverview, saveTutorOverview } from "@/lib/profile/save";
import { plainOverviewSchema, tutorOverviewSchema } from "@/lib/profile/schema";
import { currentUser } from "@/lib/session";

const invalid = () => problem(400, "Please check your details and try again.");

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  if (user.role === "tutor") {
    const input = await readBody(request, tutorOverviewSchema);
    if (!input) return invalid();
    await saveTutorOverview(user, input);
    return Response.json({ ok: true });
  }

  const input = await readBody(request, plainOverviewSchema);
  if (!input) return invalid();
  try {
    await savePlainOverview(user, input);
  } catch (error) {
    if (error instanceof PlaceNotOfferedError) {
      return problem(422, "Please choose your town again.");
    }
    // Database errors can repeat what was entered, so only log their type.
    console.error("Profile not saved:", error instanceof Error && error.name);
    return problem(500, "Something went wrong. Please try again.");
  }
  return Response.json({ ok: true });
}
