import { problem, tooManyRequests } from "@/lib/api";
import { answerSearch } from "@/lib/geography/search-request";
import { allowRequest } from "@/lib/request-limit";
import { currentUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  if (!(await allowRequest(`places:${user.id}`, { max: 30, seconds: 60 }))) {
    return tooManyRequests();
  }
  return answerSearch(request);
}
