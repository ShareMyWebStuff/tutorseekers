import { z } from "zod";
import { problem } from "@/lib/api";
import { fileStore } from "@/lib/files/store";
import { fileKey, findOwnMedia } from "@/lib/profile/media";
import { currentUser } from "@/lib/session";

/** Shows a photo or video. For now, people can only open their own. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/media/[id]">,
): Promise<Response> {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const id = z.uuid().safeParse((await params).id).data;
  const media = id ? await findOwnMedia(user.id, id) : null;
  const range = request.headers.get("range") ?? undefined;
  const file = media && (await fileStore()?.get(fileKey(media), range));
  if (!file) return problem(404, "Not found.");

  const headers = new Headers({
    "content-type": media.contentType,
    "accept-ranges": "bytes",
    // Only in this person's own browser. The file behind an address never changes.
    "cache-control": "private, max-age=3600",
  });
  for (const name of ["content-length", "content-range"]) {
    const value = file.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(file.body, { status: file.status, headers });
}
