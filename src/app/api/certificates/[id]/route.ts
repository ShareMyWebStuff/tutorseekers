import { z } from "zod";
import { problem } from "@/lib/api";
import { sendFile } from "@/lib/files/send";
import { findOwnCertificate } from "@/lib/profile/qualifications";
import { currentUser } from "@/lib/session";

/** Shows the proof of a qualification to the tutor it belongs to. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/certificates/[id]">,
): Promise<Response> {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const id = z.uuid().safeParse((await params).id).data;
  return sendFile(request, id ? await findOwnCertificate(user.id, id) : null);
}
