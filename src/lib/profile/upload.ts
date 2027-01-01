import type { MediaKind } from "@/lib/files/rules";

/**
 * Uploads a photo or video. Answers with a message if it did not work.
 * `fetch` cannot say how much has been sent, so this uses the older way.
 */
export function uploadMedia(
  kind: MediaKind,
  file: Blob,
  onProgress: (percent: number) => void,
): Promise<string | null> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    const failed = `Unable to upload your ${kind} right now. Please check your connection and try again.`;
    request.open("POST", `/api/profile/upload/${kind}`);
    // Some computers do not know the type of a .mov file. The server looks inside.
    const type = file.type.startsWith(`${kind === "photo" ? "image" : kind}/`)
      ? file.type
      : "video/mp4";
    request.setRequestHeader("content-type", type);
    request.responseType = "json";
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(Math.round((loaded / total) * 100));
    request.onload = () =>
      resolve(
        request.status === 200 ? null : (request.response?.message ?? failed),
      );
    request.onerror = () => resolve(failed);
    request.send(file);
  });
}
