import { problem, readBody, tooManyRequests } from "@/lib/api";
import { reply, startConversation } from "@/lib/messaging/conversations";
import { sendMessageSchema } from "@/lib/messaging/schema";
import { allowRequest } from "@/lib/request-limit";
import { currentUser } from "@/lib/session";

/** Sends a message to a tutor, or a reply. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const input = await readBody(request, sendMessageSchema);
  if (!input) return problem(400, "Please check your message and try again.");
  if (!(await allowRequest(`messages:${user.id}`, { max: 20, seconds: 60 }))) {
    return tooManyRequests();
  }
  const sent =
    "tutorId" in input
      ? await startConversation(user, input.tutorId, input.message)
      : await reply(user.id, input.conversationId, input.message);
  if ("problem" in sent) return problem(409, sent.problem);
  return Response.json(sent);
}
