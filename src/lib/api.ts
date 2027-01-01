import type { ZodType } from "zod";
import { IP_HEADER } from "@/lib/auth";

/** Helpers for our own JSON endpoints. */

const MAX_BODY = 10_000;

/** Reads and checks a JSON body. Null means it is not acceptable. */
export async function readBody<T>(
  request: Request,
  schema: ZodType<T>,
  maxLength = MAX_BODY,
): Promise<T | null> {
  // Browsers only send this type across sites with our permission, which we
  // never give, so other sites cannot post to us.
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("application/json")) return null;
  const text = await request.text();
  if (text.length > maxLength) return null;
  try {
    const result = schema.safeParse(JSON.parse(text));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export const problem = (status: number, message: string) =>
  Response.json({ message }, { status });

export const tooManyRequests = () =>
  problem(429, "Too many tries. Please wait a minute and try again.");

/** The visitor's address, as set by Railway. One shared value anywhere else. */
export const visitorAddress = (request: Request) =>
  request.headers.get(IP_HEADER)?.trim() || "unknown";
