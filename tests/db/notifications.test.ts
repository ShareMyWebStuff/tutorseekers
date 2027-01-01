import { createHmac } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { sql } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from "vitest";
import { GET } from "@/app/api/notifications/route";
import { POST as readRoute } from "@/app/api/notifications/read/route";
import { POST as authRoute } from "@/app/api/realtime/auth/route";
import { db, pool } from "@/db";
import { user } from "@/db/schema";
import { notify } from "@/lib/notifications";

const signedIn = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

/** Stands in for Soketi, and can be told to fail. */
const sent: { channel: string; body: string }[] = [];
let status = 200;
let soketi: Server;

beforeAll(async () => {
  soketi = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    sent.push({ channel: JSON.parse(body).channels?.[0], body });
    response.writeHead(status).end("{}");
  });
  await new Promise<void>((done) => soketi.listen(0, "127.0.0.1", done));
  const { port } = soketi.address() as AddressInfo;
  process.env.SOKETI_APP_ID = "tutorseekers";
  process.env.SOKETI_APP_KEY = "the-key";
  process.env.SOKETI_APP_SECRET = "the-secret";
  process.env.SOKETI_URL = `http://127.0.0.1:${port}`;
  process.env.SOKETI_PUBLIC_URL = "https://live.example.com";
});

beforeEach(async () => {
  sent.length = 0;
  status = 200;
  signedIn.user = null;
  await db.execute(sql`TRUNCATE "user" CASCADE`);
  await db.insert(user).values(
    ["ann", "bob"].map((id) => ({
      id,
      name: id,
      email: `${id}@example.com`,
    })),
  );
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  soketi.close();
  await pool.end();
});

const post = (body: unknown) =>
  new Request("http://localhost:3000/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const list = async () => (await GET()).json();
const message = (userId: string, title: string) =>
  notify({ userId, kind: "message", title });

it("saves a notification and tells only that person's pages to look", async () => {
  await message("ann", "Secret words");
  expect(sent.map(({ channel }) => channel)).toEqual(["private-user-ann"]);
  expect(sent[0].body).not.toContain("Secret words");

  signedIn.user = { id: "ann" };
  expect(await list()).toMatchObject({
    message: { unread: 1, items: [{ title: "Secret words" }] },
    booking: { unread: 0, items: [] },
    live: { key: "the-key", host: "live.example.com" },
  });
  signedIn.user = { id: "bob" };
  expect(await list()).toMatchObject({ message: { unread: 0, items: [] } });
});

it("still saves it when Soketi is down", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  status = 500;
  await message("ann", "Hello");
  expect(log).toHaveBeenCalledOnce();
  signedIn.user = { id: "ann" };
  expect((await list()).message.unread).toBe(1);
});

it("counts them all but lists the newest five", async () => {
  for (let i = 1; i <= 7; i++) await message("ann", `Number ${i}`);
  signedIn.user = { id: "ann" };
  const { message: found } = await list();
  expect(found.unread).toBe(7);
  expect(found.items.map((item: { title: string }) => item.title)).toEqual(
    [7, 6, 5, 4, 3].map((i) => `Number ${i}`),
  );
});

it("marks read one, or those already shown, and nobody else's", async () => {
  for (const title of ["One", "Two", "Three"]) await message("ann", title);
  signedIn.user = { id: "ann" };
  const { items } = (await list()).message;

  signedIn.user = { id: "bob" };
  expect((await readRoute(post({ id: items[0].id }))).status).toBe(204);
  await readRoute(post({ kind: "message", upTo: items[0].id }));
  signedIn.user = { id: "ann" };
  expect((await list()).message.unread).toBe(3);

  await readRoute(post({ id: items[2].id }));
  expect((await list()).message.unread).toBe(2);
  // "Four" arrives after the list was shown, so it stays.
  await message("ann", "Four");
  await readRoute(post({ kind: "booking", upTo: items[0].id }));
  expect((await list()).message.unread).toBe(3);
  await readRoute(post({ kind: "message", upTo: items[0].id }));
  expect((await list()).message.items).toMatchObject([{ title: "Four" }]);

  expect((await readRoute(post({ id: "1" }))).status).toBe(400);
});

it("lets people listen to their own channel only", async () => {
  const ask = (channel: string, socketId = "12.34") =>
    authRoute(post({ socketId, channel }));
  expect((await ask("private-user-ann")).status).toBe(401);

  signedIn.user = { id: "ann" };
  expect((await ask("private-user-bob")).status).toBe(403);
  expect((await ask("private-user-ann", "12.34:other")).status).toBe(400);
  const allowed = await ask("private-user-ann");
  const signature = createHmac("sha256", "the-secret")
    .update("12.34:private-user-ann")
    .digest("hex");
  expect(await allowed.json()).toEqual({ auth: `the-key:${signature}` });
});

it("refuses signed-out visitors", async () => {
  expect((await GET()).status).toBe(401);
  expect((await readRoute(post({ id: 1 }))).status).toBe(401);
});
