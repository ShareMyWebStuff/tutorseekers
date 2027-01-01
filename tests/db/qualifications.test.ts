import { mkdir, readdir, rm, rmdir } from "node:fs/promises";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { GET as openRoute } from "@/app/api/certificates/[id]/route";
import { POST as removeRoute } from "@/app/api/profile/qualifications/remove/route";
import { POST as saveRoute } from "@/app/api/profile/upload/qualification/route";
import { db, pool } from "@/db";
import {
  profiles,
  qualifications,
  qualificationSubjects,
  requestLimits,
  user,
} from "@/db/schema";
import { certificateRules } from "@/lib/files/rules";
import { getOwnQualifications } from "@/lib/profile/qualifications";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const people = ["qualified-ann", "qualified-bob"];
const [ann, bob] = people;
const folder = (id: string) => `.uploads/certificate/${id}`;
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

const details = {
  name: "BSc Mathematics",
  institute: "AQA",
  level: "Degree",
  year: 2010,
  subjects: [
    { subject: "Maths", grade: "2:1" },
    { subject: "Art", grade: "Pass" },
  ],
};
const pdf = (words = "one") => `%PDF-1.4\n${words}\n%%EOF\n`;

async function save(
  values: object,
  file?: string,
  headers: Record<string, string> = { "x-tutorseekers": "1" },
) {
  const form = new FormData();
  form.set("details", JSON.stringify(values));
  if (file !== undefined) form.set("file", new Blob([file]), "proof.pdf");
  const response = await saveRoute(
    new Request("http://localhost:3000/", {
      method: "POST",
      body: form,
      headers,
    }),
  );
  return response.status;
}

const remove = async (id: string) =>
  (
    await removeRoute(
      new Request("http://localhost:3000/", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({ id }),
      }),
    )
  ).status;

const open = (url: string) =>
  openRoute(new Request(`http://localhost:3000${url}`), {
    params: Promise.resolve({ id: url.split("/").at(-1)! }),
  });

it("adds a qualification that only its tutor and admins can see", async () => {
  expect(await save(details, pdf())).toBe(200);
  const [saved] = await getOwnQualifications(ann);
  expect(saved).toMatchObject({ ...details, status: "pending", note: null });
  expect(saved.certificate.isPicture).toBe(false);

  const response = await open(saved.certificate.url);
  expect(await response.text()).toBe(pdf());
  expect(response.headers.get("content-disposition")).toContain("attachment");
  expect(response.headers.get("cache-control")).toContain("private");

  signedIn.user = { id: bob, role: "tutor" };
  expect((await open(saved.certificate.url)).status).toBe(404);
  expect(await save({ ...details, id: saved.id, name: "Mine" })).toBe(404);
  expect(await save({ ...details, id: saved.id }, pdf("bob"))).toBe(404);
  expect(await remove(saved.id)).toBe(200);
  expect(await filesOf(bob)).toEqual([]);
  expect(await getOwnQualifications(ann)).toEqual([saved]);

  signedIn.user = { id: bob, role: "admin" };
  expect((await open(saved.certificate.url)).status).toBe(200);
  signedIn.user = null;
  expect((await open(saved.certificate.url)).status).toBe(401);
});

it("sends a changed qualification to be checked again", async () => {
  await save(details, pdf());
  const [{ id, certificate }] = await getOwnQualifications(ann);
  const approve = () =>
    db
      .update(qualifications)
      .set({ approvedAt: new Date(), note: null })
      .where(eq(qualifications.id, id));
  await approve();
  expect((await getOwnQualifications(ann))[0].status).toBe("verified");

  const subjects = [{ subject: "Music", grade: "1st" }];
  expect(await save({ ...details, id, year: 2011, subjects })).toBe(200);
  const [changed] = await getOwnQualifications(ann);
  expect(changed).toMatchObject({ id, year: 2011, subjects, certificate });
  expect(changed.status).toBe("pending");

  await approve();
  expect(await save({ ...details, id }, pdf("two"))).toBe(200);
  const [replaced] = await getOwnQualifications(ann);
  expect(replaced.status).toBe("pending");
  expect(await (await open(replaced.certificate.url)).text()).toBe(pdf("two"));
  expect((await open(certificate.url)).status).toBe(404);
  expect(await filesOf(ann)).toHaveLength(1);
});

it("deletes the certificate and the subjects too", async () => {
  await save(details, pdf());
  const [{ id }] = await getOwnQualifications(ann);

  // A folder in its place cannot be deleted as a file, so this fails.
  const [name] = await filesOf(ann);
  const file = `${folder(ann)}/${name}`;
  await rm(file);
  await mkdir(file);
  await expect(remove(id)).rejects.toThrow();
  expect(await getOwnQualifications(ann)).toHaveLength(1);

  await rmdir(file);
  expect(await remove(id)).toBe(200);
  expect(await getOwnQualifications(ann)).toEqual([]);
  expect(await db.select().from(qualificationSubjects)).toEqual([]);
  expect(await filesOf(ann)).toEqual([]);
});

it("refuses anything incomplete or not allowed", async () => {
  const thisYear = new Date().getFullYear();
  for (const wrong of [
    { ...details, institute: "A" },
    { ...details, level: "" },
    { ...details, year: thisYear + 1 },
    { ...details, year: thisYear - 61 },
    { ...details, subjects: [] },
    { ...details, subjects: [{ subject: "Maths", grade: " " }] },
    { ...details, approvedAt: "2020-01-01" },
  ]) {
    expect(await save(wrong, pdf())).toBe(400);
  }
  expect(await save(details)).toBe(400);
  expect(await save(details, "not a certificate")).toBe(422);
  expect(await save(details, pdf("x".repeat(certificateRules.maxBytes)))).toBe(
    413,
  );
  expect(await save(details, pdf(), {})).toBe(400);
  signedIn.user = { id: ann, role: "parent" };
  expect(await save(details, pdf())).toBe(403);
  signedIn.user = null;
  expect(await save(details, pdf())).toBe(401);
  expect(await db.$count(qualifications)).toBe(0);
  expect(await filesOf(ann)).toEqual([]);
});

it("keeps to the limit, even when two arrive together", async () => {
  await db.insert(qualifications).values(
    Array.from({ length: certificateRules.limit - 1 }, () => ({
      userId: ann,
      name: "",
      institute: "OCR",
      level: "GCSE",
      year: 2000,
      fileId: crypto.randomUUID(),
      fileType: "application/pdf",
    })),
  );
  const results = await Promise.all([
    save(details, pdf()),
    save(details, pdf()),
  ]);
  expect(results.sort()).toEqual([200, 409]);
  expect(await filesOf(ann)).toHaveLength(1);
});
