import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { prepareCertificate } from "@/lib/files/certificate";
import { preparePhoto } from "@/lib/files/photo";
import { signRequest } from "@/lib/files/r2";
import { folderStore, fileStore, r2Store } from "@/lib/files/store";
import { prepareVideo } from "@/lib/files/video";

let folder: string;
beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "files-test-"));
});
afterAll(() => rm(folder, { recursive: true, force: true }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const write = async (contents: Buffer | string) => {
  const file = path.join(folder, "upload");
  await writeFile(file, contents);
  return file;
};

it("signs requests as the storage service expects", () => {
  // The worked example in the S3 documentation, which R2 follows.
  const { authorization } = signRequest({
    method: "GET",
    url: new URL("https://examplebucket.s3.amazonaws.com/test.txt"),
    headers: { range: "bytes=0-9" },
    keyId: "AKIAIOSFODNN7EXAMPLE",
    secret: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    region: "us-east-1",
    contentHash:
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    now: new Date("2013-05-24T00:00:00Z"),
  });
  expect(authorization).toContain(
    "Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41",
  );
});

it("only stores files in R2 once every setting is there", () => {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("R2_ACCOUNT_ID", "account");
  vi.stubEnv("R2_ACCESS_KEY_ID", "key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "");
  expect(fileStore()).toBeNull();
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
  expect(fileStore()).not.toBeNull();
});

it("treats a missing file as gone, but reports other trouble", async () => {
  const store = r2Store({
    bucketUrl: "https://r2.example/bucket",
    keyId: "key",
    secret: "secret",
  });
  const answer = (status: number) => {
    const fetch = vi.fn(async () => new Response(null, { status }));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };
  const fetch = answer(404);
  expect(await store.get("photo/ann/1", "bytes=0-1")).toBeNull();
  await store.remove("photo/ann/1");
  const [url, options] = fetch.mock.calls[0] as unknown as [URL, RequestInit];
  expect(url.href).toBe("https://r2.example/bucket/photo/ann/1");
  expect(options.headers).toMatchObject({ range: "bytes=0-1" });
  await expect(store.put("photo/ann/1", new Blob(["a"]))).rejects.toThrow();
  answer(403);
  await expect(store.get("photo/ann/1")).rejects.toThrow("403");
});

it("serves parts of a file, so videos can be played from any point", async () => {
  const store = folderStore(path.relative(process.cwd(), folder));
  await store.put("video/ann/1", new Blob(["0123456789"]));
  const part = async (range?: string) => {
    const file = await store.get("video/ann/1", range);
    return [
      file?.status,
      await file?.text(),
      file?.headers.get("content-range"),
    ];
  };
  expect(await part()).toEqual([200, "0123456789", null]);
  expect(await part("bytes=2-4")).toEqual([206, "234", "bytes 2-4/10"]);
  expect(await part("bytes=7-")).toEqual([206, "789", "bytes 7-9/10"]);
  expect(await part("bytes=-2")).toEqual([206, "89", "bytes 8-9/10"]);
  expect(await part("bytes=10-")).toEqual([416, "", "bytes */10"]);
  await store.remove("video/ann/1");
  await store.remove("video/ann/1");
  expect(await store.get("video/ann/1")).toBeNull();
});

it("makes photos square and leaves out where they were taken", async () => {
  const original = await sharp({
    create: { width: 1500, height: 1200, channels: 3, background: "teal" },
  })
    .withExif({ IFD3: { GPSLatitude: "53/1 25/1 0/1", GPSLatitudeRef: "N" } })
    .jpeg()
    .toBuffer();
  expect((await sharp(original).metadata()).exif).toBeDefined();
  const photo = await preparePhoto(await write(original));
  const details = await sharp(await photo!.arrayBuffer()).metadata();
  expect(details).toMatchObject({ format: "jpeg", width: 1024, height: 1024 });
  expect(details.exif).toBeUndefined();
});

it("refuses photos that are too small or not photos", async () => {
  const small = sharp({
    create: { width: 300, height: 200, channels: 3, background: "teal" },
  });
  expect(
    await preparePhoto(await write(await small.png().toBuffer())),
  ).toBeNull();
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"/>`;
  expect(await preparePhoto(await write(drawing))).toBeNull();
  expect(await preparePhoto(await write("<html>"))).toBeNull();
});

it.each([
  ["mp4", "video/mp4"],
  ["mov", "video/mp4"],
  ["webm", "video/webm"],
])("blanks where a .%s video was filmed", async (extension, type) => {
  const file = path.join(folder, `video.${extension}`);
  await copyFile(`tests/fixtures/located.${extension}`, file);
  const before = await readFile(file);
  expect(before.includes("2.2305")).toBe(true);
  const video = await prepareVideo(file);
  expect(video?.type).toBe(type);
  const after = await readFile(file);
  expect(after.length).toBe(before.length);
  expect(after.includes("2.2305")).toBe(false);
});

it("refuses files that are not whole videos", async () => {
  const mp4 = await readFile("tests/fixtures/located.mp4");
  const webm = await readFile("tests/fixtures/located.webm");
  for (const contents of [
    "<html><script>alert(1)</script>",
    "ab",
    mp4.subarray(0, mp4.length - 50),
    webm.subarray(0, 40),
  ]) {
    expect(await prepareVideo(await write(contents))).toBeNull();
  }
});

it("cleans pictures of certificates, keeps whole PDFs, and refuses the rest", async () => {
  const picture = sharp({
    create: { width: 3000, height: 1000, channels: 3, background: "white" },
  }).withExif({ IFD0: { Copyright: "SECRET-PLACE" } });
  const saved = await prepareCertificate(
    await write(await picture.clone().jpeg().toBuffer()),
  );
  const bytes = Buffer.from(await saved!.arrayBuffer());
  expect(saved?.type).toBe("image/jpeg");
  expect(bytes.toString("latin1")).not.toContain("SECRET-PLACE");
  // The shape is kept, unlike a profile photo.
  expect(await sharp(bytes).metadata()).toMatchObject({
    width: 2400,
    height: 800,
  });

  const pdf = "%PDF-1.4\nmade up\n%%EOF\n";
  const kept = await prepareCertificate(await write(pdf));
  expect(kept?.type).toBe("application/pdf");
  expect(await kept?.text()).toBe(pdf);

  for (const wrong of [
    "%PDF-1.4 cut short",
    "<html>%PDF-1.4 %%EOF</html>",
    await picture.clone().webp().toBuffer(),
  ]) {
    expect(await prepareCertificate(await write(wrong))).toBeNull();
  }
});
