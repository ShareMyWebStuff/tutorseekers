import { z } from "zod";
import { problem } from "@/lib/api";
import { sendFile } from "@/lib/files/send";
import { findDbsFile } from "@/lib/profile/dbs";
import { currentUser } from "@/lib/session";

/** Shows a page of a DBS certificate to its tutor or an admin. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/dbs/[id]">,
): Promise<Response> {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const id = z.uuid().safeParse((await params).id).data;
  return sendFile(request, id ? await findDbsFile(user, id) : null, false);
}
