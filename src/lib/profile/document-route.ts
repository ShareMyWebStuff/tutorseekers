import "server-only";
import { openAsBlob } from "node:fs";
import { writeFile } from "node:fs/promises";
import type { ZodType } from "zod";
import { problem, tooManyRequests } from "@/lib/api";
import { prepareCertificate } from "@/lib/files/certificate";
import { receiveFile } from "@/lib/files/receive";
import { inMegabytes } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import { allowRequest } from "@/lib/request-limit";
import { currentUser } from "@/lib/session";

/** Room for the details that come with the files. */
const MAX_DETAILS = 50_000;

/**
 * An endpoint where tutors save some details with their documents in one go, so
 * a file is never kept for something that was not finished. The details are
 * JSON in "details". `save` answers with what is wrong, if anything.
 */
export const documentRoute =
  <T>({
    schema,
    maxFiles,
    maxBytes,
    formats,
    save,
  }: {
    schema: ZodType<T>;
    maxFiles: number;
    /** For each file. */
    maxBytes: number;
    formats: string;
    save: (
      userId: string,
      input: T,
      files: Blob[],
    ) => Promise<{ status: number; message: string } | null>;
  }) =>
  async (request: Request): Promise<Response> => {
    const user = await currentUser();
    if (!user) return problem(401, "Please sign in first.");
    if (user.role !== "tutor") return problem(403, "Only tutors can do this.");
    // Browsers only send a header of our own across sites with our permission,
    // which we never give, so other sites cannot post to us.
    if (request.headers.get("x-tutorseekers") !== "1") {
      return problem(400, "Please check your details and try again.");
    }
    if (
      !(await allowRequest(`upload:${user.id}`, { max: 30, seconds: 3600 }))
    ) {
      return tooManyRequests();
    }

    const maxTotal = maxFiles * maxBytes + MAX_DETAILS;
    return receiveFile(request, maxTotal, async (path) => {
      const tooBig = `The file did not arrive in full, or is over ${inMegabytes(maxBytes)}. Please try again.`;
      if (!path) return problem(413, tooBig);
      const form = await readForm(request, path);
      const input = schema.safeParse(form?.details);
      if (!form || !input.success || form.files.length > maxFiles) {
        return problem(400, "Please check your details and try again.");
      }
      if (form.files.length > 0 && !fileStore()) {
        return problem(503, "Certificates cannot be added yet.");
      }
      if (form.files.some(({ size }) => size > maxBytes)) {
        return problem(413, tooBig);
      }

      const documents: Blob[] = [];
      for (const file of form.files) {
        // Each file is only a part of what arrived, so it is written again.
        await writeFile(path, Buffer.from(await file.arrayBuffer()));
        const document = await prepareCertificate(path);
        if (!document) {
          return problem(
            422,
            `We could not read that file. Please use ${formats}.`,
          );
        }
        // A PDF is still on the disk, where the next file will replace it.
        documents.push(
          new Blob([await document.arrayBuffer()], { type: document.type }),
        );
      }
      const wrong = await save(user.id, input.data, documents);
      return wrong
        ? problem(wrong.status, wrong.message)
        : Response.json({ ok: true });
    });
  };

async function readForm(request: Request, path: string) {
  try {
    const form = await new Response(await openAsBlob(path), {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    }).formData();
    return {
      details: JSON.parse(String(form.get("details"))) as unknown,
      files: form.getAll("file").filter((each) => each instanceof Blob),
    };
  } catch {
    return null;
  }
}
