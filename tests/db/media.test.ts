import { readFile, rm } from "node:fs/promises";
import { eq, sql } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { GET as openRoute } from "@/app/api/media/[id]/route";
import { POST as activeRoute } from "@/app/api/profile/media/active/route";
import { POST as removeRoute } from "@/app/api/profile/media/remove/route";
import { POST as uploadRoute } from "@/app/api/profile/upload/[kind]/route";
import { db, pool } from "@/db";
import { profileMedia, profiles, requestLimits, user } from "@/db/schema";
import { mediaRules } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import { addMedia, fileKey, getOwnMedia } from "@/lib/profile/media";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const people = ["media-ann", "media-bob"];
const [ann, bob] = people;

beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user" CASCADE`);
  await db.delete(requestLimits);
  const now = new Date();
  for (const id of people) {
    await db
      .insert(user)
      .values({ id, name: "Sam", email: `${id}@example.com` });
    await db.insert(profiles).values({
      userId: id,
      preferredName: "Sam",
      town: "Didsbury",
      postcode: "M20 2RN",
      countryCode: "GB",
      safeguardingConfirmedAt: now,
      over18ConfirmedAt: now,
      onlyAccountConfirmedAt: now,
      termsConfirmedAt: now,
    });
  }
  signedIn.user = { id: ann, role: "tutor" };
});
afterAll(async () => {
  for (const id of people) {
    for (const kind of ["photo", "video"]) {
      await rm(`.uploads/${kind}/${id}`, { recursive: true, force: true });
    }
  }
  await pool.end();
});

const photo = () =>
  sharp({
    create: { width: 400, height: 400, channels: 3, background: "teal" },
  })
    .jpeg()
    .toBuffer();

const upload = async (
  kind: string,
  body: Buffer | string,
  headers: Record<string, string> = {},
) =>
  (
    await uploadRoute(
      new Request("http://localhost:3000/", {
        method: "POST",
        headers: {
          "content-type": kind === "photo" ? "image/jpeg" : "video/mp4",
          ...headers,
        },
        body: typeof body === "string" ? body : new Uint8Array(body),
      }),
      { params: Promise.resolve({ kind }) },
    )
  ).status;

const open = (id: string, headers = {}) =>
  openRoute(new Request("http://localhost:3000/", { headers }), {
    params: Promise.resolve({ id }),
  });

const send = async (
  route: (request: Request) => Promise<Response>,
  body: object,
) =>
  (
    await route(
      new Request("http://localhost:3000/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    )
  ).status;

const approve = (id: string) =>
  db
    .update(profileMedia)
    .set({ approvedAt: new Date() })
    .where(eq(profileMedia.id, id));

it("keeps a photo that only its owner and admins can open", async () => {
  expect(await upload("photo", await photo())).toBe(200);
  const [saved] = await getOwnMedia(ann);
  expect(saved).toMatchObject({
    kind: "photo",
    status: "pending",
    isActive: false,
  });
  const answer = await open(saved.id);
  expect(answer.status).toBe(200);
  expect(answer.headers.get("content-type")).toBe("image/jpeg");
  expect(answer.headers.get("cache-control")).toContain("private");
  expect((await answer.arrayBuffer()).byteLength).toBeGreaterThan(100);

  expect((await open("not-an-id")).status).toBe(404);
  signedIn.user = { id: bob, role: "tutor" };
  expect((await open(saved.id)).status).toBe(404);
  signedIn.user = { id: bob, role: "admin" };
  expect((await open(saved.id)).status).toBe(200);
  signedIn.user = null;
  expect((await open(saved.id)).status).toBe(401);
});

it("sends parts of a video", async () => {
  const video = await readFile("tests/fixtures/located.mp4");
  expect(await upload("video", video)).toBe(200);
  const [{ id }] = await getOwnMedia(ann);
  const answer = await open(id, { range: "bytes=4-7" });
  expect(answer.status).toBe(206);
  expect(await answer.text()).toBe("ftyp");
  expect(answer.headers.get("content-range")).toBe(`bytes 4-7/${video.length}`);
});

it("only lets tutors add videos, and only signed-in people add anything", async () => {
  const video = await readFile("tests/fixtures/located.mp4");
  signedIn.user = { id: ann, role: "parent" };
  expect(await upload("video", video)).toBe(403);
  expect(await upload("photo", await photo())).toBe(200);
  signedIn.user = null;
  expect(await upload("photo", await photo())).toBe(401);
});

it("refuses what it cannot use", async () => {
  expect(await upload("passport", "x")).toBe(404);
  expect(await upload("photo", "x", { "content-type": "text/plain" })).toBe(
    400,
  );
  expect(await upload("photo", "<html>")).toBe(422);
  expect(await upload("video", await photo())).toBe(422);
  expect(await upload("photo", "")).toBe(413);
  // Says it is longer than what arrives, as when a connection drops.
  expect(await upload("photo", "x", { "content-length": "50" })).toBe(413);
  const large = Buffer.alloc(mediaRules.photo.maxBytes + 1);
  expect(await upload("photo", large)).toBe(413);
  expect(await getOwnMedia(ann)).toEqual([]);
});

it("says so when file storage is not set up", async () => {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("R2_ACCOUNT_ID", "");
  expect(await upload("photo", await photo())).toBe(503);
  vi.unstubAllEnvs();
});

it("never keeps more than the limit, even when two arrive together", async () => {
  const { limit } = mediaRules.photo;
  const added = await Promise.all(
    Array.from({ length: limit + 2 }, () =>
      addMedia({
        id: crypto.randomUUID(),
        userId: ann,
        kind: "photo",
        contentType: "image/jpeg",
      }),
    ),
  );
  expect(added.filter(Boolean)).toHaveLength(limit);
  expect(await upload("photo", await photo())).toBe(409);
});

it("shows one approved photo at a time", async () => {
  await upload("photo", await photo());
  await upload("photo", await photo());
  const [first, second] = await getOwnMedia(ann);
  const choose = (id: string | null) =>
    send(activeRoute, { kind: "photo", id });
  const active = async () =>
    (await getOwnMedia(ann)).filter((m) => m.isActive).map((m) => m.id);

  expect(await choose(first.id)).toBe(422);
  await approve(first.id);
  await approve(second.id);
  expect(await choose(first.id)).toBe(200);
  expect(await choose(second.id)).toBe(200);
  expect(await active()).toEqual([second.id]);
  signedIn.user = { id: bob, role: "tutor" };
  expect(await choose(second.id)).toBe(422);
  signedIn.user = { id: ann, role: "tutor" };
  expect(await choose(null)).toBe(200);
  expect(await active()).toEqual([]);
});

it("deletes the file as well, and only for its owner", async () => {
  await upload("photo", await photo());
  const [{ id }] = await getOwnMedia(ann);
  const key = fileKey({ id, kind: "photo", userId: ann });
  signedIn.user = { id: bob, role: "tutor" };
  expect(await send(removeRoute, { id })).toBe(200);
  expect(await fileStore()!.get(key)).not.toBeNull();
  signedIn.user = { id: ann, role: "tutor" };
  expect(await send(removeRoute, { id })).toBe(200);
  expect(await fileStore()!.get(key)).toBeNull();
  expect(await getOwnMedia(ann)).toEqual([]);
});
