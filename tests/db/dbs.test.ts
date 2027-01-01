import { readdir, rm } from "node:fs/promises";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { GET as openRoute } from "@/app/api/dbs/[id]/route";
import { POST as removeRoute } from "@/app/api/profile/dbs/remove/route";
import { POST as saveRoute } from "@/app/api/profile/upload/dbs/route";
import { db, pool } from "@/db";
import { dbsCertificates, profiles, requestLimits, user } from "@/db/schema";
import { addDays, ukToday } from "@/lib/availability";
import { dbsRules } from "@/lib/files/rules";
import { addDbs, getOwnDbs } from "@/lib/profile/dbs";
import { getPublicTeaching } from "@/lib/profile/public";
import { dbsSchema, dbsValidUntil } from "@/lib/profile/schema";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const people = ["dbs-ann", "dbs-bob"];
const [ann, bob] = people;
const folder = (id: string) => `.uploads/dbs/${id}`;
const clearFiles = () =>
  Promise.all(
    people.map((id) => rm(folder(id), { recursive: true, force: true })),
  );
const filesOf = (id: string) => readdir(folder(id)).catch(() => []);

beforeEach(async () => {
  await clearFiles();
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
  await clearFiles();
  await pool.end();
});

const lastMonth = addDays(ukToday(), -30);
const details = { number: "001234567890", issuedOn: lastMonth };
const pdf = (words: string) => `%PDF-1.4\n${words}\n%%EOF\n`;

async function save(values: object, files: string[]) {
  const form = new FormData();
  form.set("details", JSON.stringify(values));
  for (const file of files) form.append("file", new Blob([file]), "a.pdf");
  const response = await saveRoute(
    new Request("http://localhost:3000/", {
      method: "POST",
      body: form,
      headers: { "x-tutorseekers": "1" },
    }),
  );
  return response.status;
}
const open = (url: string) =>
  openRoute(new Request(`http://localhost:3000${url}`), {
    params: Promise.resolve({ id: url.split("/").at(-1)! }),
  });
const remove = async (id: string) =>
  (
    await removeRoute(
      new Request("http://localhost:3000/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      }),
    )
  ).status;
const isPublic = async () =>
  (await getPublicTeaching(ann, "2026-01-05")).isDbsVerified;

it("keeps a certificate that only its tutor and admins can open", async () => {
  expect(await save(details, [pdf("one"), pdf("two")])).toBe(200);
  const [saved] = await getOwnDbs(ann);
  expect(saved).toMatchObject({ ...details, status: "pending", note: null });
  const first = await open(saved.files[0].url);
  expect(await first.text()).toBe(pdf("one"));
  expect(first.headers.get("cache-control")).toBe("private, no-store");
  expect(await (await open(saved.files[1].url)).text()).toBe(pdf("two"));

  const openAs = async (user: typeof signedIn.user) => {
    signedIn.user = user;
    return (await open(saved.files[0].url)).status;
  };
  expect(await openAs({ id: bob, role: "tutor" })).toBe(404);
  expect(await remove(saved.id)).toBe(200);
  expect(await openAs({ id: bob, role: "parent" })).toBe(404);
  expect(await openAs(null)).toBe(401);
  expect(await openAs({ id: bob, role: "admin" })).toBe(200);

  signedIn.user = { id: ann, role: "tutor" };
  expect(await remove(saved.id)).toBe(200);
  expect(await getOwnDbs(ann)).toEqual([]);
  expect(await filesOf(ann)).toEqual([]);
});

it("refuses what it cannot use, and keeps no files from it", async () => {
  const one = [pdf("one")];
  expect(await save({ ...details, number: "12345" }, one)).toBe(400);
  expect(await save({ ...details, issuedOn: addDays(ukToday(), 1) }, one)).toBe(
    400,
  );
  expect(
    await save({ ...details, issuedOn: addDays(ukToday(), -370) }, one),
  ).toBe(400);
  expect(await save(details, [])).toBe(400);
  expect(
    await save(details, Array<string>(dbsRules.maxFiles + 1).fill(one[0])),
  ).toBe(400);
  expect(await save(details, [pdf("one"), "<html>"])).toBe(422);
  signedIn.user = { id: ann, role: "parent" };
  expect(await save(details, one)).toBe(403);
  expect(await getOwnDbs(ann)).toEqual([]);
  expect(await filesOf(ann)).toEqual([]);
});

it("never keeps more than the limit, even when several arrive together", async () => {
  const page = new Blob(["page"], { type: "application/pdf" });
  const added = await Promise.all(
    Array.from({ length: dbsRules.limit + 2 }, () =>
      addDbs(ann, details, [page]),
    ),
  );
  expect(added.filter(Boolean)).toHaveLength(dbsRules.limit);
  expect(await filesOf(ann)).toHaveLength(dbsRules.limit);
  expect(await save(details, [pdf("one")])).toBe(409);
});

it("only tells others about an approved certificate that is in date", async () => {
  await save(details, [pdf("one")]);
  expect(await isPublic()).toBe(false);
  const change = (values: Partial<typeof dbsCertificates.$inferInsert>) =>
    db
      .update(dbsCertificates)
      .set(values)
      .where(eq(dbsCertificates.userId, ann));
  await change({ approvedAt: new Date() });
  expect(await isPublic()).toBe(true);
  expect(
    JSON.stringify(await getPublicTeaching(ann, "2026-01-05")),
  ).not.toContain(details.number);
  await change({ issuedOn: addDays(ukToday(), -370) });
  expect(await isPublic()).toBe(false);
  expect((await getOwnDbs(ann))[0].status).toBe("expired");
});

it("counts a certificate for 12 months", () => {
  expect(dbsValidUntil("2026-01-15")).toBe("2027-01-15");
  expect(dbsValidUntil("2024-02-29")).toBe("2025-03-01");
  const problem = (issuedOn: string) =>
    dbsSchema.safeParse({ ...details, issuedOn }).error?.issues[0].message;
  expect(problem(ukToday())).toBeUndefined();
  expect(problem("")).toBe("Please enter the issue date.");
});
