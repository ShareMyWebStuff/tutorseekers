import { z } from "zod";
import { problem } from "@/lib/api";
import { sendFile } from "@/lib/files/send";
import { fileKey } from "@/lib/profile/media";
import { findVisibleMedia } from "@/lib/profile/public";
import { currentUser } from "@/lib/session";

/** Shows someone's own photo or video, or one on a profile they may see. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/media/[id]">,
): Promise<Response> {
  const user = await currentUser();
  const id = z.uuid().safeParse((await params).id).data;
  const media = id ? await findVisibleMedia(user, id) : null;
  if (!media && !user) return problem(401, "Please sign in first.");
  return sendFile(
    request,
    media && { key: fileKey(media), contentType: media.contentType },
  );
}
