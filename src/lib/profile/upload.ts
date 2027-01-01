import type { MediaKind } from "@/lib/files/rules";
import type { QualificationInput } from "./schema";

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
export function uploadQualification(
  details: QualificationInput,
  certificate: File | null,
  onProgress: OnProgress,
): Promise<string | null> {
  const form = new FormData();
  form.set("details", JSON.stringify(details));
  if (certificate) form.set("file", certificate);
  return send(
    "qualification",
    form,
    { "x-tutorseekers": "1" },
    "Unable to save your qualification right now.",
    onProgress,
  );
}

/** `fetch` cannot say how much has been sent, so this uses the older way. */
function send(
  what: MediaKind | "qualification",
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
