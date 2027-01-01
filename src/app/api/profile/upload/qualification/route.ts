import { openAsBlob } from "node:fs";
import { writeFile } from "node:fs/promises";
import { problem, tooManyRequests } from "@/lib/api";
import { prepareCertificate } from "@/lib/files/certificate";
import { receiveFile } from "@/lib/files/receive";
import { certificateRules, inMegabytes } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import { saveQualification } from "@/lib/profile/qualifications";
import { qualificationSchema } from "@/lib/profile/schema";
import { allowRequest } from "@/lib/request-limit";
import { currentUser } from "@/lib/session";

const { maxBytes, formats, limit } = certificateRules;
/** Room for the details that come with the file. */
const MAX_DETAILS = 50_000;

/**
 * Saves a qualification with its certificate in one go, so a file is never kept
 * for a qualification that was not finished. The details are JSON in "details".
 */
export async function POST(request: Request): Promise<Response> {
  const user = await currentUser();
  if (!user) return problem(401, "Please sign in first.");
  if (user.role !== "tutor") return problem(403, "Only tutors can do this.");
  // Browsers only send a header of our own across sites with our permission,
  // which we never give, so other sites cannot post to us.
  if (request.headers.get("x-tutorseekers") !== "1") {
    return problem(400, "Please check your details and try again.");
  }
  if (!(await allowRequest(`upload:${user.id}`, { max: 30, seconds: 3600 }))) {
    return tooManyRequests();
  }

  return receiveFile(request, maxBytes + MAX_DETAILS, async (path) => {
    const tooBig = `The file did not arrive in full, or is over ${inMegabytes(maxBytes)}. Please try again.`;
    if (!path) return problem(413, tooBig);
    const form = await readForm(request, path);
    const input = qualificationSchema.safeParse(form?.details).data;
    if (!form || !input) {
      return problem(400, "Please check your details and try again.");
    }

    let certificate: Blob | null = null;
    if (form.file) {
      if (!fileStore()) {
        return problem(503, "Certificates cannot be added yet.");
      }
      if (form.file.size > maxBytes) return problem(413, tooBig);
      // The form's file is its own part of what arrived, so it is written again.
      await writeFile(path, Buffer.from(await form.file.arrayBuffer()));
      certificate = await prepareCertificate(path);
      if (!certificate) {
        return problem(
          422,
          `We could not read that file. Please use ${formats}.`,
        );
      }
    }
    switch (await saveQualification(user.id, input, certificate)) {
      case "saved":
        return Response.json({ ok: true });
      case "missing":
        return problem(404, "That qualification has been deleted.");
      case "full":
        return problem(
          409,
          `You can have up to ${limit} qualifications. Please delete one first.`,
        );
      case "no certificate":
        return problem(400, "Please choose your certificate.");
    }
  });
}

async function readForm(request: Request, path: string) {
  try {
    const form = await new Response(await openAsBlob(path), {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    }).formData();
    const file = form.get("file");
    return {
      details: JSON.parse(String(form.get("details"))) as unknown,
      file: file instanceof Blob ? file : null,
    };
  } catch {
    return null;
  }
}
