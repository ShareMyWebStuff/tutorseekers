/** Each person's own channel. Soketi asks us before letting anyone in. */
export const userChannel = (userId: string) => `private-user-${userId}`;

/** Says "look again", and nothing else. The browser then asks our own server. */
export const NOTIFICATIONS_CHANGED = "notifications-changed";
