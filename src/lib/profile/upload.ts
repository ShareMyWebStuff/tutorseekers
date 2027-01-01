import type { MediaKind } from "@/lib/files/rules";
import type { DbsInput, QualificationInput } from "./schema";

type OnProgress = (percent: number) => void;

/** Uploads a photo or video. Answers with a message if it did not work. */
export function uploadMedia(
  kind: MediaKind,
  file: Blob,
  onProgress: OnProgress,
): Promise<string | null> {
  // Some computers do not know the type of a .mov file. The server looks inside.
  const type = file.type.startsWith(`${kind === "photo" ? "image" : kind}/`)
    ? file.type
    : "video/mp4";
  return send(
    kind,
    file,
    { "content-type": type },
    `Unable to upload your ${kind} right now.`,
    onProgress,
  );
}

/** Saves a qualification, with its certificate if there is a new one. */
export const uploadQualification = (
  details: QualificationInput,
  certificate: File | null,
  onProgress: OnProgress,
) =>
  uploadDocuments(
    "qualification",
    details,
    certificate ? [certificate] : [],
    onProgress,
  );

/** Saves a DBS certificate with its pages. */
export const uploadDbs = (
  details: DbsInput,
  files: File[],
  onProgress: OnProgress,
) => uploadDocuments("dbs", details, files, onProgress);

function uploadDocuments(
  what: "qualification" | "dbs",
  details: object,
  files: File[],
  onProgress: OnProgress,
): Promise<string | null> {
  const form = new FormData();
  form.set("details", JSON.stringify(details));
  for (const file of files) form.append("file", file);
  const name = what === "dbs" ? "DBS certificate" : what;
  return send(
    what,
    form,
    { "x-tutorseekers": "1" },
    `Unable to save your ${name} right now.`,
    onProgress,
  );
}

/** `fetch` cannot say how much has been sent, so this uses the older way. */
function send(
  what: MediaKind | "qualification" | "dbs",
  body: Blob | FormData,
  headers: Record<string, string>,
  failed: string,
  onProgress: OnProgress,
): Promise<string | null> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    const failure = `${failed} Please check your connection and try again.`;
    request.open("POST", `/api/profile/upload/${what}`);
    for (const [name, value] of Object.entries(headers)) {
      request.setRequestHeader(name, value);
    }
    request.responseType = "json";
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(Math.round((loaded / total) * 100));
    request.onload = () =>
      resolve(
        request.status === 200 ? null : (request.response?.message ?? failure),
      );
    request.onerror = () => resolve(failure);
    request.send(body);
  });
}
