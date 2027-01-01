import { problem, readBody } from "@/lib/api";
import { markReadSchema } from "@/lib/notification-types";
import { markRead } from "@/lib/notifications";
import { currentUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const what = await readBody(request, markReadSchema);
  if (!what) return problem(400, "That request was not understood.");
  await markRead(user.id, what);
  return new Response(null, { status: 204 });
}
