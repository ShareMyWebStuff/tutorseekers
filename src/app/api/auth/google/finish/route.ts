import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { problem, readBody, tooManyRequests, visitorAddress } from "@/lib/api";
import { enterWithGoogle } from "@/lib/google/enter";
import { googleNotices } from "@/lib/google/notices";
import { endVisit, findVisit, VISIT_COOKIE } from "@/lib/google/visit";
import { allowRequest } from "@/lib/request-limit";
import { PlaceNotOfferedError } from "@/lib/geography/resolve-place";
import { signUpDetailsSchema } from "@/lib/sign-up/schema";

const schema = z.strictObject({ details: signUpDetailsSchema });

/** Makes the account of someone Google has already identified. */
export async function POST(request: NextRequest) {
  const key = `google-finish:${visitorAddress(request)}`;
  if (!(await allowRequest(key, { max: 10, seconds: 600 }))) {
    return tooManyRequests();
  }
  const input = await readBody(request, schema);
  if (!input) return problem(400, "Please check your details and try again.");
  const token = request.cookies.get(VISIT_COOKIE)?.value;
  const visit = await findVisit(token);
  if (!token || !visit?.identity) {
    return problem(401, googleNotices.expired.text);
  }

  try {
    const entry = await enterWithGoogle(
      visit.identity,
      request.headers,
      input.details,
    );
    if (entry.status !== "signed-in") {
      const notice = entry.status === "suspended" ? "suspended" : "not-linked";
      return problem(409, googleNotices[notice].text);
    }
    const response = NextResponse.json({ url: visit.next });
    await endVisit(token, response);
    for (const cookie of entry.cookies) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  } catch (error) {
    if (error instanceof PlaceNotOfferedError) {
      return problem(422, googleNotices.town.text);
    }
    console.error("Google failed:", error instanceof Error && error.name);
    return problem(500, "Something went wrong. Please try again.");
  }
}
