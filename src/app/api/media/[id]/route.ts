import { z } from "zod";
import { problem } from "@/lib/api";
import { sendFile } from "@/lib/files/send";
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
  return sendFile(
    request,
    media && { key: fileKey(media), contentType: media.contentType },
  );
}
