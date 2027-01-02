import "server-only";
import type { ZodType } from "zod";
import { problem, readBody } from "@/lib/api";
import { PlaceNotOfferedError } from "@/lib/geography/resolve-place";
import type { Role } from "@/lib/roles";
import { currentUser } from "@/lib/session";

/**
 * An endpoint that saves part of someone's own profile. `save` answers false
 * if the choices are not ones we offer, or with a message saying what is wrong.
 */
export const memberRoute =
  <T>(
    schema: ZodType<T>,
    save: (userId: string, input: T) => Promise<boolean | string | void>,
    only?: readonly Role[],
  ) =>
  async (request: Request): Promise<Response> => {
    const user = await currentUser();
    if (!user) return problem(401, "Please sign in first.");
    if (only && !only.includes(user.role)) {
      return problem(403, "Your kind of account cannot do this.");
    }
    const input = await readBody(request, schema);
    if (!input) return problem(400, "Please check your details and try again.");
    const outcome = await save(user.id, input);
    if (outcome === false) {
      return problem(422, "Please make your choices again.");
    }
    if (typeof outcome === "string") return problem(409, outcome);
    return Response.json({ ok: true });
  };

/** The same, for the parts that only tutors have. */
export const tutorRoute = <T>(
  schema: ZodType<T>,
  save: (userId: string, input: T) => Promise<boolean | string | void>,
) => memberRoute(schema, save, ["tutor"]);

/** Saves someone's name and location, and answers the request. */
export async function saveLocated(
  save: () => Promise<void>,
): Promise<Response> {
  try {
    await save();
  } catch (error) {
    if (error instanceof PlaceNotOfferedError) {
      return problem(422, "Please choose your town again.");
    }
    // Database errors can repeat what was entered, so only log their type.
    console.error("Profile not saved:", error instanceof Error && error.name);
    return problem(500, "Something went wrong. Please try again.");
  }
  return Response.json({ ok: true });
}
