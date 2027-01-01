import "server-only";
import { openAsBlob } from "node:fs";
import sharp from "sharp";

/** Large enough to read the small print. */
const MAX_SIDE = 2400;

/**
 * Checks the proof of a qualification. Pictures are saved again as a JPEG,
 * which leaves out hidden details such as where they were taken. Documents are
 * kept as they are. Null if it is not a picture or a PDF.
 */
export async function prepareCertificate(path: string): Promise<Blob | null> {
  const file = await openAsBlob(path, { type: "application/pdf" });
  if ((await file.slice(0, 5).text()) === "%PDF-") {
    // Near the end of every whole PDF, so one cut short is refused.
    return (await file.slice(-2048).text()).includes("%%EOF") ? file : null;
  }
  try {
    const image = sharp(path, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (format !== "jpeg" && format !== "png") return null;
    const jpeg = await image
      .rotate()
      .flatten({ background: "white" })
      .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
    return new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" });
  } catch {
    return null;
  }
}
