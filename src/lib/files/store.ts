import "server-only";
import { openAsBlob } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { appEnv } from "@/lib/env";
import { signRequest } from "./r2";

/** Where people's files are kept. Nothing in it has a public address. */
export type FileStore = {
  put(key: string, file: Blob): Promise<void>;
  /**
   * Null if it is not there. `range` is a browser's Range header, which videos
   * need. The answer's status, length and range headers can be passed on.
   */
  get(key: string, range?: string): Promise<Response | null>;
  /** Does nothing if it is already gone. */
  remove(key: string): Promise<void>;
};

/** A folder locally, or Cloudflare R2. Null until R2's settings are filled in. */
export function fileStore(): FileStore | null {
  const environment = appEnv();
  if (environment === "local") return folderStore(".uploads");
  const setting = (name: string) => process.env[name]?.trim();
  const accountId = setting("R2_ACCOUNT_ID");
  const keyId = setting("R2_ACCESS_KEY_ID");
  const secret = setting("R2_SECRET_ACCESS_KEY");
  if (!accountId || !keyId || !secret) return null;
  return r2Store({
    // The address for buckets kept in the EU, as ours are (src/lib/buckets.ts).
    bucketUrl: `https://${accountId}.eu.r2.cloudflarestorage.com/tutorseekers-${environment}-photos`,
    keyId,
    secret,
  });
}

export function r2Store({
  bucketUrl,
  keyId,
  secret,
}: {
  bucketUrl: string;
  keyId: string;
  secret: string;
}): FileStore {
  async function call(
    method: "GET" | "PUT" | "DELETE",
    key: string,
    { headers, body }: { headers?: Record<string, string>; body?: Blob } = {},
  ) {
    const url = new URL(`${bucketUrl}/${key}`);
    const response = await fetch(url, {
      method,
      headers: signRequest({ method, url, headers, keyId, secret }),
      body,
      cache: "no-store",
    });
    if (response.ok || response.status === 416) return response;
    await response.body?.cancel();
    if (response.status === 404 && method !== "PUT") return null;
    throw new Error(`R2 refused ${method}: ${response.status}`);
  }
  return {
    put: async (key, body) => void (await call("PUT", key, { body })),
    get: (key, range) => call("GET", key, { headers: range ? { range } : {} }),
    remove: async (key) => void (await call("DELETE", key)),
  };
}

export function folderStore(folder: string): FileStore {
  const locate = (key: string) =>
    path.join(/* turbopackIgnore: true */ process.cwd(), folder, key);
  return {
    async put(key, file) {
      await mkdir(path.dirname(locate(key)), { recursive: true });
      await writeFile(locate(key), Readable.fromWeb(file.stream() as never));
    },
    async get(key, range) {
      const found = await stat(locate(key)).catch(() => null);
      if (!found) return null;
      const file = await openAsBlob(locate(key));
      const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(range ?? "") ?? [];
      if (!from && !to) {
        return new Response(file, {
          headers: { "content-length": String(file.size) },
        });
      }
      // "bytes=-5" means the last five.
      const start = from ? Number(from) : Math.max(0, file.size - Number(to));
      const end =
        from && to ? Math.min(Number(to), file.size - 1) : file.size - 1;
      if (start > end) {
        return new Response(null, {
          status: 416,
          headers: { "content-range": `bytes */${file.size}` },
        });
      }
      return new Response(file.slice(start, end + 1), {
        status: 206,
        headers: {
          "content-length": String(end - start + 1),
          "content-range": `bytes ${start}-${end}/${file.size}`,
        },
      });
    },
    remove: (key) => rm(locate(key), { force: true }),
  };
}
