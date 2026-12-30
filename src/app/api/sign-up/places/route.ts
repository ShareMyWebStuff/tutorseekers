import { tooManyRequests, visitorAddress } from "@/lib/api";
import { answerSearch } from "@/lib/geography/search-request";
import { allowRequest } from "@/lib/request-limit";

/** The town list in sign-up. Open to visitors, so it is limited by address. */
export async function POST(request: Request) {
  const key = `sign-up-places:${visitorAddress(request)}`;
  if (!(await allowRequest(key, { max: 30, seconds: 60 }))) {
    return tooManyRequests();
  }
  return answerSearch(request);
}
