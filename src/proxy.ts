import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { appEnv } from "@/lib/env";
import { contentSecurityPolicy } from "@/lib/security-policy";

export function proxy(request: NextRequest) {
  const response = guardStaging(request);
  response.headers.set("content-security-policy", contentSecurityPolicy());
  return response;
}

/**
 * Puts staging behind a password and hides it from search engines. This is not
 * the site's login: every protected page and action checks that for itself.
 */
function guardStaging(request: NextRequest) {
  if (appEnv() !== "staging") return NextResponse.next();

  const response = passwordMatches(request.headers.get("authorization"))
    ? NextResponse.next()
    : new NextResponse("This is a private test site.", {
        status: 401,
        headers: {
          "www-authenticate": 'Basic realm="TutorSeekers staging"',
        },
      });
  response.headers.set("x-robots-tag", "noindex, nofollow");
  return response;
}

function passwordMatches(header: string | null): boolean {
  const expected = process.env.STAGING_PASSWORD?.trim();
  // With no password set, staging stays shut rather than open to everyone.
  if (!expected || !header?.startsWith("Basic ")) return false;
  const decoded = Buffer.from(header.slice(6), "base64").toString();
  // Any username will do.
  const given = decoded.slice(decoded.indexOf(":") + 1);
  return timingSafeEqual(hash(given), hash(expected));
}

const hash = (text: string) => createHash("sha256").update(text).digest();

export const config = {
  // Railway's health check, emails and the Next.js image resizer cannot give a
  // password. The images folder only holds public artwork. Uploads are left out
  // because Next.js cuts long ones short here. They need a signed-in user.
  matcher: ["/((?!api/health$|api/profile/upload/|images/).*)"],
};
