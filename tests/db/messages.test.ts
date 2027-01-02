import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { POST as readRoute } from "@/app/api/messages/read/route";
import { POST as removeRoute } from "@/app/api/messages/remove/route";
import { POST as sendRoute } from "@/app/api/messages/route";
import { db, pool } from "@/db";
import {
  conversations,
  messages,
  notifications,
  profiles,
  user,
} from "@/db/schema";
import { getConversation, getInbox } from "@/lib/messaging/conversations";

type Person = { id: string; role: string };
const signedIn = vi.hoisted(() => ({ user: null as Person | null }));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const people: Person[] = [
  { id: "tutor", role: "tutor" },
  { id: "parent", role: "parent" },
  { id: "student", role: "student" },
  { id: "admin", role: "admin" },
];

beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user", request_limits CASCADE`);
  const now = new Date();
  for (const { id, role } of people) {
    await db.insert(user).values({
      id,
      name: id,
      email: `${id}@example.com`,
      emailVerified: true,
      role,
    });
    await db.insert(profiles).values({
      userId: id,
      preferredName: `The ${id}`,
      lastName: "Secretname",
      town: "Didsbury",
      postcode: "M20 2RN",
      countryCode: "GB",
      safeguardingConfirmedAt: now,
      over18ConfirmedAt: now,
      onlyAccountConfirmedAt: now,
      termsConfirmedAt: now,
    });
  }
});
afterAll(() => pool.end());

type Route = typeof sendRoute;
async function post(route: Route, as: string | null, body: object) {
  signedIn.user = people.find(({ id }) => id === as) ?? null;
  const response = await route(
    new Request("http://localhost:3000/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  return { status: response.status, ...(await response.json()) };
}

const ask = (from: string | null, tutorId = "tutor", message = "Hello there") =>
  post(sendRoute, from, { tutorId, message });
const answer = (from: string, conversationId: string, message: string) =>
  post(sendRoute, from, { conversationId, message });
const remove = (from: string, conversationId: string) =>
  post(removeRoute, from, { conversationId });
const words = async (userId: string, id: string) =>
  (await getConversation(userId, id))?.messages.map(({ body }) => body);
const told = (userId: string) =>
  db.select().from(notifications).where(eq(notifications.userId, userId));

async function read(userId: string, conversationId: string) {
  const found = await getConversation(userId, conversationId);
  return post(readRoute, userId, {
    conversationId,
    upTo: found!.messages.at(-1)!.id,
  });
}

it("carries a conversation between a parent and a tutor", async () => {
  const { status, conversationId } = await ask("parent");
  expect(status).toBe(200);
  expect(await getInbox("tutor")).toMatchObject([
    { name: "The parent", latestMessage: "Hello there", unread: 1 },
  ]);
  expect(await getInbox("parent")).toMatchObject([
    { name: "The tutor", unread: 0 },
  ]);
  expect(await told("tutor")).toMatchObject([
    {
      kind: "message",
      title: "The parent",
      body: "Hello there",
      href: `/member/messages?thread=${conversationId}`,
    },
  ]);

  await answer("tutor", conversationId, " Hi! ");
  await answer("tutor", conversationId, "Which year?");
  expect(await words("parent", conversationId)).toEqual([
    "Hello there",
    "Hi!",
    "Which year?",
  ]);
  expect(await getInbox("parent")).toMatchObject([
    { latestMessage: "Which year?", unread: 2 },
  ]);
  const seen = await getConversation("parent", conversationId);
  expect(seen).toMatchObject({ name: "The tutor", town: "Didsbury" });
  expect(seen!.messages.map(({ isMine }) => isMine)).toEqual([
    true,
    false,
    false,
  ]);
  const everything = JSON.stringify([seen, await getInbox("parent")]);
  for (const secret of [/@/, /M20/, /Secretname/]) {
    expect(everything).not.toMatch(secret);
  }
});

it("marks messages as seen only once the recipient has read them", async () => {
  const { conversationId } = await ask("parent");
  const isSeen = async () =>
    (await getConversation("parent", conversationId))!.messages.map(
      ({ isRead }) => isRead,
    );
  await read("parent", conversationId);
  await read("student", conversationId).catch(() => {});
  expect(await isSeen()).toEqual([false]);

  const shown = await getConversation("tutor", conversationId);
  // Arrives after the page was shown, so it stays unread.
  await answer("parent", conversationId, "One more thing");
  await post(readRoute, "tutor", {
    conversationId,
    upTo: shown!.messages[0].id,
  });
  expect(await isSeen()).toEqual([true, false]);
  expect(await getInbox("tutor")).toMatchObject([{ unread: 1 }]);
  expect(await told("tutor")).toEqual([]);
});

it("starts a new conversation each time, the latest message first", async () => {
  const first = (await ask("parent")).conversationId;
  const second = (await ask("student")).conversationId;
  const third = (await ask("parent")).conversationId;
  const order = async () => (await getInbox("tutor")).map(({ id }) => id);
  expect(await order()).toEqual([third, second, first]);
  await answer("parent", first, "Back to this");
  expect(await order()).toEqual([first, third, second]);
});

it("only starts conversations with tutors people can see", async () => {
  expect((await ask(null)).status).toBe(401);
  expect((await ask("tutor")).message).toMatch(/your own/);
  for (const id of ["parent", "student", "admin", "nobody"]) {
    expect((await ask(id === "parent" ? "student" : "parent", id)).status).toBe(
      409,
    );
  }
  expect((await ask("admin")).status).toBe(200);
  await db.update(user).set({ banned: true }).where(eq(user.id, "tutor"));
  expect((await ask("parent")).status).toBe(409);
});

it("keeps everyone else out of a conversation", async () => {
  const { conversationId } = await ask("parent");
  for (const outsider of ["student", "admin"]) {
    expect(await getConversation(outsider, conversationId)).toBeNull();
    expect(await getInbox(outsider)).toEqual([]);
    expect((await answer(outsider, conversationId, "Hi")).status).toBe(409);
    expect((await remove(outsider, conversationId)).status).toBe(409);
    await post(readRoute, outsider, { conversationId, upTo: 2_000_000_000 });
  }
  expect(await getInbox("tutor")).toMatchObject([{ unread: 1 }]);
  expect(await words("parent", conversationId)).toEqual(["Hello there"]);
});

it("does not deliver replies to a banned person", async () => {
  const { conversationId } = await ask("parent");
  await db.update(user).set({ banned: true }).where(eq(user.id, "parent"));
  expect(await answer("tutor", conversationId, "Hi")).toMatchObject({
    status: 409,
    message: "This account is not currently accepting messages.",
  });
  expect(await words("tutor", conversationId)).toEqual(["Hello there"]);
});

it("deletes a conversation for one person, then for good", async () => {
  const { conversationId } = await ask("parent");
  expect((await remove("tutor", conversationId)).status).toBe(200);
  expect(await getInbox("tutor")).toEqual([]);
  expect(await getConversation("tutor", conversationId)).toBeNull();
  expect(await told("tutor")).toEqual([]);
  expect((await answer("tutor", conversationId, "Hi")).status).toBe(409);
  expect(await words("parent", conversationId)).toEqual(["Hello there"]);

  // A new message brings it back, without the ones they deleted.
  await answer("parent", conversationId, "Still there?");
  expect(await words("tutor", conversationId)).toEqual(["Still there?"]);
  expect(await words("parent", conversationId)).toHaveLength(2);

  await remove("parent", conversationId);
  expect(await db.select().from(messages)).toHaveLength(1);
  await remove("tutor", conversationId);
  expect(await db.select().from(messages)).toEqual([]);
  expect(await db.select().from(conversations)).toEqual([]);
});

it("leaves nothing behind when both delete at the same moment", async () => {
  for (let i = 0; i < 10; i++) {
    const { conversationId } = await ask("admin");
    await Promise.all(
      ["admin", "tutor"].map((id) => remove(id, conversationId)),
    );
  }
  expect(await db.select().from(messages)).toEqual([]);
  expect(await db.select().from(conversations)).toEqual([]);
});

it("allows 20 messages a minute", async () => {
  const { conversationId } = await ask("parent");
  for (let i = 1; i < 20; i++) {
    expect((await answer("parent", conversationId, "Hi")).status).toBe(200);
  }
  expect((await answer("parent", conversationId, "Hi")).status).toBe(429);
  expect((await answer("tutor", conversationId, "Hi")).status).toBe(200);
});
