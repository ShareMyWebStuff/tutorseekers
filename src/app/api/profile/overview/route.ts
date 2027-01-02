import { problem, readBody } from "@/lib/api";
import { saveLocated } from "@/lib/profile/route";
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
  return saveLocated(() => savePlainOverview(user, input));
}
