"use client";

/**
 * How the parts of a page tell each other that something may have changed: a
 * live notification arrived, a message was read, or the page came back into
 * view. Each part then asks the server again.
 */
const EVENT = "tutorseekers:look-again";

export const lookAgain = () => window.dispatchEvent(new Event(EVENT));

/** Returns how to stop listening. */
export function onLookAgain(look: () => void): () => void {
  window.addEventListener(EVENT, look);
  return () => window.removeEventListener(EVENT, look);
}
