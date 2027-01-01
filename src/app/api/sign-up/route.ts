import { problem, readBody, tooManyRequests, visitorAddress } from "@/lib/api";
import { PlaceNotOfferedError } from "@/lib/geography/resolve-place";
import { allowRequest } from "@/lib/request-limit";
import { createAccount } from "@/lib/sign-up/create-account";
import { signUpSchema } from "@/lib/sign-up/schema";

export async function POST(request: Request) {
  const key = `sign-up:${visitorAddress(request)}`;
  if (!(await allowRequest(key, { max: 10, seconds: 600 }))) {
    return tooManyRequests();
  }
  const input = await readBody(request, signUpSchema);
  if (!input) return problem(400, "Please check your details and try again.");

  try {
    await createAccount(input);
  } catch (error) {
    if (error instanceof PlaceNotOfferedError) {
      return problem(422, "Please go back and choose your town again.");
    }
    // Database errors can repeat what was entered, so only log their type.
    console.error("Sign-up failed:", error instanceof Error && error.name);
    return problem(500, "Something went wrong. Please try again.");
  }
  // The same answer whether or not the address already had an account.
  return Response.json({ ok: true });
}
