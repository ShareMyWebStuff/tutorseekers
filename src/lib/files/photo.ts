import "server-only";
import sharp from "sharp";
import { photoSize } from "./rules";

/**
 * Checks a photo and saves it again as a square JPEG. That leaves out the
 * hidden details cameras add, such as where it was taken. Null if it will not do.
 */
export async function preparePhoto(path: string): Promise<Blob | null> {
  try {
    const image = sharp(path, { limitInputPixels: 50_000_000 });
    const { format, width, height } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format)) return null;
    if (Math.min(width, height) < photoSize.min) return null;
    const jpeg = await image
      .rotate()
      .flatten({ background: "white" })
      .resize(photoSize.max, photoSize.max, {
        fit: "cover",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85 })
      .toBuffer();
    return new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" });
  } catch {
    return null;
  }
}
