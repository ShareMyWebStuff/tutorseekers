import { removeConversation } from "@/lib/messaging/conversations";
import { removeConversationSchema } from "@/lib/messaging/schema";
import { memberRoute } from "@/lib/profile/route";

export const POST = memberRoute(
  removeConversationSchema,
  async (userId, { conversationId }) =>
    (await removeConversation(userId, conversationId)) ||
    "This conversation could not be found.",
);
