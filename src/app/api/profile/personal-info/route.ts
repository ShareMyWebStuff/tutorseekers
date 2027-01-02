import { problem, readBody } from "@/lib/api";
import { saveLocated } from "@/lib/profile/route";
import { savePersonalInfo } from "@/lib/profile/save";
import { personalInfoSchema } from "@/lib/profile/schema";
import { currentUser } from "@/lib/session";

/** Tutors only. Everyone else changes their details with their profile. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  if (user.role !== "tutor") {
    return problem(403, "Your kind of account cannot do this.");
  }
  const input = await readBody(request, personalInfoSchema);
  if (!input) return problem(400, "Please check your details and try again.");
  return saveLocated(() => savePersonalInfo(user.id, input));
}
