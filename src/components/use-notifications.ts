"use client";

import { useCallback, useEffect, useState } from "react";
import { lookAgain, onLookAgain } from "@/components/look-again";
import type { MarkRead, NotificationsResponse } from "@/lib/notification-types";
import { NOTIFICATIONS_CHANGED, userChannel } from "@/lib/realtime/channel";
import type { RealtimeConnection } from "@/lib/realtime/settings";

/** Someone's unread notifications, kept up to date while the page is open. */
export function useNotifications(userId: string) {
  const [data, setData] = useState<NotificationsResponse | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications");
      if (response.ok) setData(await response.json());
    } catch {
      // Offline. It tries again when the connection or the page comes back.
    }
  }, []);

  useEffect(() => {
    // Covers anything missed while a phone or laptop was asleep.
    const onVisible = () => {
      if (document.visibilityState === "visible") lookAgain();
    };
    const stop = onLookAgain(() => void refresh());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it sets state only after the answer arrives
    void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const live = data?.live;
  // Text, so that an equal answer does not reconnect.
  const connection = live ? JSON.stringify(live) : null;
  useEffect(() => {
    if (!connection) return;
    return listen(JSON.parse(connection), userId, lookAgain);
  }, [connection, userId]);

  const markRead = useCallback(
    async (what: MarkRead) => {
      try {
        await fetch("/api/notifications/read", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(what),
          // Following a link must not cancel it.
          keepalive: true,
        });
      } catch {
        // They stay unread, and can be tried again.
      }
      await refresh();
    },
    [refresh],
  );

  return { data, markRead };
}

/** Connects to Soketi. Returns how to disconnect. */
function listen(
  { key, host, port, secure }: RealtimeConnection,
  userId: string,
  onChange: () => void,
): () => void {
  let stopped = false;
  let disconnect = () => {};

  // Loaded only for signed-in people, as nobody else needs it.
  void import("pusher-js").then(({ default: Pusher }) => {
    if (stopped) return;
    const client = new Pusher(key, {
      // Required by the library, but only used for Pusher's own servers.
      cluster: "",
      wsHost: host,
      wsPort: port,
      wssPort: port,
      forceTLS: secure,
      enabledTransports: ["ws", "wss"],
      channelAuthorization: {
        transport: "ajax",
        endpoint: "/api/realtime/auth",
        customHandler: ({ socketId, channelName }, callback) => {
          fetch("/api/realtime/auth", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ socketId, channel: channelName }),
          })
            .then(async (response) => {
              if (!response.ok) throw new Error(`Status ${response.status}`);
              callback(null, await response.json());
            })
            .catch((error: Error) => callback(error, null));
        },
      },
    });
    client
      .subscribe(userChannel(userId))
      .bind(NOTIFICATIONS_CHANGED, onChange)
      // Also after every reconnection, for anything missed in between.
      .bind("pusher:subscription_succeeded", onChange);
    disconnect = () => client.disconnect();
  });

  return () => {
    stopped = true;
    disconnect();
  };
}
