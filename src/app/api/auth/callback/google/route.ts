import { NextResponse, type NextRequest } from "next/server";
import { appUrl } from "@/lib/env";
import { enterWithGoogle } from "@/lib/google/enter";
import type { GoogleNotice } from "@/lib/google/notices";
import { readIdentity } from "@/lib/google/provider";
import {
  endVisit,
  findVisit,
  updateVisit,
  VISIT_COOKIE,
  type Visit,
} from "@/lib/google/visit";
import { PlaceNotOfferedError } from "@/lib/geography/resolve-place";

const go = (path: string) => NextResponse.redirect(new URL(path, appUrl()));

/** Back to the form they came from, which says what happened. */
const goBack = (notice: GoogleNotice, visit?: Visit | null) =>
  visit?.details
    ? go(`/sign-up?google=${notice}`)
    : go(`/sign-in?google=${notice}&next=${visit?.next ?? "/member"}`);

/** Google sends people back here. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const token = request.cookies.get(VISIT_COOKIE)?.value;
  const found = await findVisit(token);
  // The state shows that this browser asked for this answer.
  if (!token || !found?.request || query.get("state") !== found.request.state) {
    return goBack("failed");
  }
  const { request: asked, ...visit } = found;
  await updateVisit(token, visit);

  const code = query.get("code");
  if (!code) {
    const cancelled = query.get("error") === "access_denied";
    return goBack(cancelled ? "cancelled" : "failed", visit);
  }

  try {
    const identity = await readIdentity(code, asked.codeVerifier);
    // Kept in case the form needs filling in, or a town choosing again.
    await updateVisit(token, { ...visit, identity });
    const entry = await enterWithGoogle(
      identity,
      request.headers,
      visit.details,
    );
    if (entry.status === "no-account") return go("/sign-up?google=register");

    const response =
      entry.status === "signed-in"
        ? go(visit.next)
        : go(`/sign-in?google=${entry.status}`);
    await endVisit(token, response);
    if (entry.status === "signed-in") {
      for (const cookie of entry.cookies) {
        response.headers.append("set-cookie", cookie);
      }
    }
    return response;
  } catch (error) {
    if (error instanceof PlaceNotOfferedError) return goBack("town", visit);
    // The details could hold an address or token, so only log their type.
    console.error("Google failed:", error instanceof Error && error.name);
    return goBack("failed", visit);
  }
}
