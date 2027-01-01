import "server-only";
import { problem } from "@/lib/api";
import { fileStore } from "./store";

/**
 * Sends someone's file. Check that they may see it first. The file behind an
 * address must never change, as their browser keeps a copy for an hour.
 */
export async function sendFile(
  request: Request,
  file: { key: string; contentType: string } | null,
  /** False for files that should not stay on a shared computer. */
  mayKeep = true,
): Promise<Response> {
  const range = request.headers.get("range") ?? undefined;
  const found = file && (await fileStore()?.get(file.key, range));
  if (!found) return problem(404, "Not found.");

  const headers = new Headers({
    "content-type": file.contentType,
    "accept-ranges": "bytes",
    "cache-control": mayKeep ? "private, max-age=3600" : "private, no-store",
  });
  if (file.contentType === "application/pdf") {
    // Saved rather than opened, as documents can hold scripts.
    headers.set(
      "content-disposition",
      'attachment; filename="certificate.pdf"',
    );
  }
  for (const name of ["content-length", "content-range"]) {
    const value = found.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(found.body, { status: found.status, headers });
}
