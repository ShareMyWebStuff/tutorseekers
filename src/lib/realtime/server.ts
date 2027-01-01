import Pusher from "pusher";
import { NOTIFICATIONS_CHANGED, userChannel } from "./channel";
import { serverSettings } from "./settings";

/** Soketi speaks Pusher's language, so Pusher's library talks to it. */
let client: Pusher | undefined;

function soketi(): Pusher | null {
  const settings = serverSettings();
  if (!settings) return null;
  return (client ??= new Pusher({
    appId: settings.appId,
    key: settings.key,
    secret: settings.secret,
    host: settings.host,
    port: String(settings.port),
    useTLS: settings.secure,
    timeout: 2000,
  }));
}

/**
 * Tells someone's open pages that they have something new. Never fails: the
 * notification is already saved, and shows on their next page.
 */
export async function announce(userId: string): Promise<void> {
  try {
    await soketi()?.trigger(userChannel(userId), NOTIFICATIONS_CHANGED, {});
  } catch (error) {
    console.error(
      "Live notification not sent:",
      error instanceof Error ? error.message : "unknown error",
    );
  }
}

/** Signs a browser's request to listen. Check who is asking first. */
export function signChannel(socketId: string, userId: string) {
  return soketi()?.authorizeChannel(socketId, userChannel(userId)) ?? null;
}
