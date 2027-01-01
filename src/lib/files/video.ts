import "server-only";
import { openAsBlob } from "node:fs";
import { open, type FileHandle } from "node:fs/promises";

/**
 * Checks that a file really is a video we accept, and blanks the hidden details
 * phones add, such as where it was filmed. The picture and sound are untouched.
 * It changes the file it is given. Null if it is not an MP4, MOV or WebM.
 */
export async function prepareVideo(path: string): Promise<Blob | null> {
  const file = await open(path, "r+");
  let type: string | null;
  try {
    const { size } = await file.stat();
    const start = await read(file, 0, 4);
    type =
      start.toString("hex") === "1a45dfa3"
        ? await cleanWebm(file, size)
        : await cleanMp4(file, size);
  } catch (error) {
    if (!(error instanceof BadVideo)) throw error;
    type = null;
  } finally {
    await file.close();
  }
  return type ? openAsBlob(path, { type }) : null;
}

class BadVideo extends Error {}

async function read(file: FileHandle, at: number, length: number) {
  const buffer = Buffer.alloc(length);
  const { bytesRead } = await file.read(buffer, 0, length, at);
  return buffer.subarray(0, bytesRead);
}

async function blank(file: FileHandle, from: number, to: number) {
  const zeros = Buffer.alloc(64 * 1024);
  for (let at = from; at < to; at += zeros.length) {
    await file.write(zeros, 0, Math.min(zeros.length, to - at), at);
  }
}

const firstBoxes = ["ftyp", "wide", "free", "skip", "mdat", "moov"];

/**
 * MP4 and MOV files are boxes inside boxes, each starting with its length and
 * a four-letter name. Details about the video are in "udta", "meta" and "uuid".
 */
async function cleanMp4(file: FileHandle, size: number) {
  let hasVideo = false;
  let boxes = 0;

  async function walk(from: number, to: number) {
    for (let at = from; at < to;) {
      const header = await read(file, at, 16);
      if (header.length < 8 || ++boxes > 10_000) throw new BadVideo();
      const name = header.toString("latin1", 4, 8);
      let headerLength = 8;
      let length = header.readUInt32BE(0);
      if (length === 1 && header.length === 16) {
        headerLength = 16;
        length = Number(header.readBigUInt64BE(8));
      } else if (length === 0) {
        // Zero means "the rest". Some MOV lists also end in four zero bytes.
        length = to - at;
      }
      const end = at + length;
      if (length < headerLength || end > to) throw new BadVideo();
      if (at === 0 && !firstBoxes.includes(name)) throw new BadVideo();
      if (["udta", "meta", "uuid"].includes(name)) {
        await blank(file, at + headerLength, end);
        // "free" means unused space.
        await file.write("free", at + 4, "latin1");
      } else if (["moov", "trak", "mdia"].includes(name)) {
        await walk(at + headerLength, end);
      } else if (name === "hdlr") {
        // Says what a track is: "vide" for pictures, "soun" for sound.
        const handler = await read(file, at + headerLength + 8, 4);
        if (handler.toString("latin1") === "vide") hasVideo = true;
      }
      at = end;
    }
  }

  await walk(0, size);
  // Browsers that refuse "video/quicktime" still play most MOV files as this.
  return hasVideo ? "video/mp4" : null;
}

const SEGMENT = 0x18538067;
const TAGS = 0x1254c367;

/** WebM files are similar, but the lengths of names and lengths vary. */
async function cleanWebm(file: FileHandle, size: number) {
  const intro = await readElement(file, 0);
  const kind = await read(file, intro.start, Math.min(intro.length, 100));
  if (!kind.includes("webm")) return null;
  const segment = await readElement(file, intro.start + intro.length);
  if (segment.id !== SEGMENT) return null;

  const end = Math.min(size, segment.start + segment.length);
  for (let at = segment.start; at < end;) {
    const element = await readElement(file, at);
    // Videos recorded live do not say how long each part is, and have no tags.
    if (element.length === Infinity) break;
    const next = element.start + element.length;
    if (next > end) throw new BadVideo();
    if (element.id === TAGS && next - at >= 9) {
      // Becomes one "void" element, with its length written in eight bytes.
      const header = Buffer.from([0xec, 1, 0, 0, 0, 0, 0, 0, 0]);
      header.writeUIntBE(next - at - 9, 3, 6);
      await file.write(header, 0, 9, at);
      await blank(file, at + 9, next);
    }
    at = next;
  }
  return "video/webm";
}

async function readElement(file: FileHandle, at: number) {
  const header = await read(file, at, 12);
  /** The position of the first 1 in a byte says how many bytes are used. */
  const bytesUsed = (index: number) => {
    const used = Math.clz32(header[index] ?? 0) - 23;
    if (used > 8 || index + used > header.length) throw new BadVideo();
    return used;
  };
  const idLength = bytesUsed(0);
  if (idLength > 4) throw new BadVideo();
  const used = bytesUsed(idLength);
  const bytes = [...header.subarray(idLength, idLength + used)];
  const largestFirst = 0xff >> used;
  bytes[0] &= largestFirst;
  const isUnknown =
    bytes[0] === largestFirst && bytes.slice(1).every((byte) => byte === 0xff);
  return {
    id: header.readUIntBE(0, idLength),
    start: at + idLength + used,
    // All ones means the length is not known.
    length: isUnknown
      ? Infinity
      : bytes.reduce((total, byte) => total * 256 + byte, 0),
  };
}
