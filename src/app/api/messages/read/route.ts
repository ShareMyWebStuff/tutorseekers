import { markConversationRead } from "@/lib/messaging/conversations";
import { readConversationSchema } from "@/lib/messaging/schema";
import { memberRoute } from "@/lib/profile/route";

export const POST = memberRoute(readConversationSchema, markConversationRead);
