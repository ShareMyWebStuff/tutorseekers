import "server-only";
import type { ZodType } from "zod";
import { problem, readBody } from "@/lib/api";
import { currentUser } from "@/lib/session";

/**
 * An endpoint that saves part of a tutor's own profile. `save` answers false
 * if the choices are not ones we offer.
 */
export const tutorRoute =
  <T>(
    schema: ZodType<T>,
    save: (userId: string, input: T) => Promise<boolean | void>,
  ) =>
  async (request: Request): Promise<Response> => {
    const user = await currentUser();
    if (!user) return problem(401, "Please sign in first.");
    if (user.role !== "tutor") return problem(403, "Only tutors can do this.");
    const input = await readBody(request, schema);
    if (!input) return problem(400, "Please check your details and try again.");
    if ((await save(user.id, input)) === false) {
      return problem(422, "Please make your choices again.");
    }
    return Response.json({ ok: true });
  };
