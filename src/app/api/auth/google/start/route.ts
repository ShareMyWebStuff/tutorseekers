import { NextResponse } from "next/server";
import { z } from "zod";
import { problem, readBody, tooManyRequests, visitorAddress } from "@/lib/api";
import { googlePage, googleSettings } from "@/lib/google/provider";
import { createVisit, randomToken, setVisitCookie } from "@/lib/google/visit";
import { allowRequest } from "@/lib/request-limit";
import { safeReturnPath } from "@/lib/session";
import { signUpDetailsSchema } from "@/lib/sign-up/schema";

const schema = z.strictObject({
  next: z.string().optional(),
  /** Sent from the last step of sign-up. */
  details: signUpDetailsSchema.optional(),
});

/** Remembers what the person was doing, and says where Google's page is. */
export async function POST(request: Request) {
  const key = `google:${visitorAddress(request)}`;
  if (!(await allowRequest(key, { max: 20, seconds: 600 }))) {
    return tooManyRequests();
  }
  const input = await readBody(request, schema);
  if (!input) return problem(400, "Please check your details and try again.");
  if (!googleSettings()) {
    return problem(
      503,
      "Google is not available yet. Please use your email address instead.",
    );
  }
  const google = { state: randomToken(), codeVerifier: randomToken() };
  const url = await googlePage(google);
  const token = await createVisit({
    next: safeReturnPath(input.next),
    details: input.details,
    request: google,
  });
  const response = NextResponse.json({ url: url.toString() });
  setVisitCookie(response, token);
  return response;
}
