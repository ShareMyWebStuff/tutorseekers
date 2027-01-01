import { randomUUID } from "node:crypto";
import { problem, tooManyRequests } from "@/lib/api";
import { preparePhoto } from "@/lib/files/photo";
import { receiveFile } from "@/lib/files/receive";
import { inMegabytes, mediaKinds, mediaRules } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import { prepareVideo } from "@/lib/files/video";
import { addMedia, fileKey, hasRoom } from "@/lib/profile/media";
import { allowRequest } from "@/lib/request-limit";
import { currentUser } from "@/lib/session";

/**
 * Takes one photo or video, as the whole body. src/proxy.ts leaves this address
 * out, as Next.js would cut large files short, so everything is checked here.
 */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/profile/upload/[kind]">,
): Promise<Response> {
  const { kind: name } = await params;
  const kind = mediaKinds.find((each) => each === name);
  if (!kind) return problem(404, "Not found.");
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  if (kind === "video" && user.role !== "tutor") {
    return problem(403, "Only tutors can do this.");
  }
  // Browsers only send these types across sites with our permission, which we
  // never give, so other sites cannot post to us.
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith(kind === "photo" ? "image/" : "video/")) {
    return problem(400, `Please choose a ${kind}.`);
  }
  const store = fileStore();
  if (!store) return problem(503, "Photos and videos cannot be added yet.");

  const { limit, maxBytes, formats } = mediaRules[kind];
  const tooBig = `The ${kind} did not arrive in full, or is over ${inMegabytes(maxBytes)}. Please try again.`;
  const full = `You can have up to ${limit} ${kind}s. Please delete one first.`;
  if (Number(request.headers.get("content-length")) > maxBytes) {
    return problem(413, tooBig);
  }
  if (!(await hasRoom(user.id, kind))) return problem(409, full);
  if (!(await allowRequest(`upload:${user.id}`, { max: 30, seconds: 3600 }))) {
    return tooManyRequests();
  }

  return receiveFile(request, maxBytes, async (path) => {
    if (!path) return problem(413, tooBig);
    const file = await (kind === "photo" ? preparePhoto : prepareVideo)(path);
    if (!file) {
      return problem(
        422,
        `We could not read that ${kind}. Please use ${formats}.`,
      );
    }
    const media = { id: randomUUID(), userId: user.id, kind };
    const key = fileKey(media);
    try {
      await store.put(key, file);
    } catch (error) {
      console.error("Upload:", error instanceof Error ? error.message : error);
      return problem(502, `Unable to save your ${kind}. Please try again.`);
    }
    try {
      if (await addMedia({ ...media, contentType: file.type })) {
        return Response.json({ ok: true });
      }
    } catch (error) {
      await store.remove(key);
      throw error;
    }
    await store.remove(key);
    return problem(409, full);
  });
}
