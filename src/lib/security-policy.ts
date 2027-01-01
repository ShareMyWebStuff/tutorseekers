import { realtimeConnection } from "@/lib/realtime/settings";

/**
 * What pages may load. Built for each request rather than with the site, as
 * the address for live notifications is only known once the site is running.
 */
export function contentSecurityPolicy(): string {
  const development = process.env.NODE_ENV === "development";
  const live = realtimeConnection();
  return [
    "default-src 'self'",
    // Next.js puts small scripts in its pages.
    `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // "blob:" is a file someone has picked but not uploaded yet.
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    ...(live
      ? [
          `connect-src 'self' ${live.secure ? "wss" : "ws"}://${live.host}:${live.port}`,
        ]
      : []),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
