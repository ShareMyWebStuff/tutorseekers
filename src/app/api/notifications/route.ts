import { problem } from "@/lib/api";
import type { NotificationsResponse } from "@/lib/notification-types";
import { unreadNotifications } from "@/lib/notifications";
import { realtimeConnection } from "@/lib/realtime/settings";
import { currentUser } from "@/lib/session";

export async function GET() {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  const [message, booking] = await Promise.all([
    unreadNotifications(user.id, "message"),
    unreadNotifications(user.id, "booking"),
  ]);
  return Response.json(
    {
      message,
      booking,
      live: realtimeConnection(),
    } satisfies NotificationsResponse,
    { headers: { "cache-control": "no-store" } },
  );
}
