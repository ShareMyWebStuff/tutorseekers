import { decisionSchema } from "@/lib/admin/check-types";
import { decide } from "@/lib/admin/checks";
import { problem, readBody } from "@/lib/api";
import { currentUser } from "@/lib/session";

/** Approves what someone has submitted, or sends it back with a note. */
export async function POST(request: Request): Promise<Response> {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  if (user.role !== "admin") return problem(403, "Only admins can do this.");
  // Room for three long notes, even if every character needs escaping.
  const decision = await readBody(request, decisionSchema, 20_000);
  if (!decision) return problem(400, "Please check your note and try again.");
  if (await decide(user.id, decision)) return Response.json({ ok: true });
  return problem(
    409,
    "That was changed or checked by someone else since you opened it. This is the latest.",
  );
}
