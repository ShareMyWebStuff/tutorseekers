/** How a browser connects to Soketi. None of this is secret. */
export type RealtimeConnection = {
  key: string;
  host: string;
  port: number;
  secure: boolean;
};

const setting = (name: string) => process.env[name]?.trim() || undefined;

/** Null when live notifications are switched off. The site works without them. */
export function realtimeConnection(): RealtimeConnection | null {
  const key = setting("SOKETI_APP_KEY");
  const url = readUrl("SOKETI_PUBLIC_URL");
  if (!key || !url || !serverSettings()) return null;
  return { key, ...url };
}

/** For the server only: it can send to anyone. */
export function serverSettings() {
  const appId = setting("SOKETI_APP_ID");
  const key = setting("SOKETI_APP_KEY");
  const secret = setting("SOKETI_APP_SECRET");
  const url = readUrl("SOKETI_URL");
  return appId && key && secret && url ? { appId, key, secret, ...url } : null;
}

/** Before Soketi has an address, Railway gives us "https://" and no more. */
function readUrl(name: string) {
  const value = setting(name);
  if (!value || !URL.canParse(value)) return null;
  const { protocol, hostname, port } = new URL(value);
  if (!hostname || !/^https?:$/.test(protocol)) return null;
  const secure = protocol === "https:";
  return { host: hostname, port: Number(port) || (secure ? 443 : 80), secure };
}
