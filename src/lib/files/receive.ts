import "server-only";
import { createWriteStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

/**
 * Saves an upload to a temporary file while `work` uses it, so large files
 * never fill the memory. Gives `work` null if the upload was too big or cut short.
 */
export async function receiveFile<T>(
  request: Request,
  maxBytes: number,
  work: (path: string | null) => Promise<T>,
): Promise<T> {
  const folder = await mkdtemp(path.join(tmpdir(), "upload-"));
  try {
    const file = path.join(folder, "file");
    return await work((await save(request, file, maxBytes)) ? file : null);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function save(request: Request, file: string, maxBytes: number) {
  if (!request.body) return false;
  let received = 0;
  const count = new Transform({
    transform(chunk: Buffer, _, done) {
      received += chunk.length;
      done(received > maxBytes ? new Error("Too big") : null, chunk);
    },
  });
  try {
    await pipeline(
      Readable.fromWeb(request.body as Parameters<typeof Readable.fromWeb>[0]),
      count,
      createWriteStream(file),
    );
  } catch {
    return false;
  }
  const expected = request.headers.get("content-length");
  return received > 0 && (!expected || Number(expected) === received);
}
