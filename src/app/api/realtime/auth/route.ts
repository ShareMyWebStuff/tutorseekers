import { z } from "zod";
import { problem, readBody } from "@/lib/api";
import { userChannel } from "@/lib/realtime/channel";
import { signChannel } from "@/lib/realtime/server";
import { currentUser } from "@/lib/session";

const schema = z.object({
  socketId: z.string().regex(/^\d+\.\d+$/),
  channel: z.string(),
});

/** Lets a browser listen to its own person's channel, and no other. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const body = await readBody(request, schema);
  if (!body) return problem(400, "That request was not understood.");
  if (body.channel !== userChannel(user.id)) {
    return problem(403, "That channel is not yours.");
  }
  const signed = signChannel(body.socketId, user.id);
  if (!signed) return problem(503, "Live notifications are switched off.");
  return Response.json(signed, { headers: { "cache-control": "no-store" } });
}
