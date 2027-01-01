import { eq, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as callback } from "@/app/api/auth/callback/google/route";
import { POST as finish } from "@/app/api/auth/google/finish/route";
import { POST as start } from "@/app/api/auth/google/start/route";
import { db, pool } from "@/db";
import { account, places, profiles, user, verification } from "@/db/schema";
import { auth } from "@/lib/auth";
import { createAccount } from "@/lib/sign-up/create-account";
import { codeFor } from "../fake-google.mjs";
import { parentInput, tutorInput } from "../sign-up-fixture";

const sent = vi.hoisted(() => [] as { kind: string; to: string }[]);
vi.mock("@/lib/email/send", () => ({
  sendEmail: async (email: { kind: string; to: string }) => sent.push(email),
}));

const site = "http://localhost:3000";
const sam = {
  sub: "google-sam",
  email: "Sam@example.com",
  given_name: "Sam",
  family_name: "Example",
};

/** The form as the browser sends it, with no email or password. */
function detailsOf(input: typeof parentInput | typeof tutorInput) {
  const details: Record<string, unknown> = { ...input };
  for (const name of ["email", "password", "repeatPassword"]) {
    delete details[name];
  }
  return details;
}
const parent = detailsOf(parentInput);

/** Keeps cookies between requests, as a browser does. */
function visitor() {
  const jar = new Map<string, string>();
  const headers = () => ({
    "content-type": "application/json",
    cookie: [...jar].map(([name, value]) => `${name}=${value}`).join("; "),
  });
  const keep = (response: Response) => {
    for (const cookie of response.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(cookie)!;
      if (value) jar.set(name, value);
      else jar.delete(name);
    }
    return response;
  };
  const post = (path: string, body: unknown) =>
    new NextRequest(`${site}/api/auth/google/${path}`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
  const visit = {
    jar,
    start: async (body: unknown) => keep(await start(post("start", body))),
    finish: async (body: unknown) => keep(await finish(post("finish", body))),
    callback: async (query: Record<string, string>) => {
      const url = `${site}/api/auth/callback/google?${new URLSearchParams(query)}`;
      const response = await callback(
        new NextRequest(url, { headers: headers() }),
      );
      return keep(response).headers.get("location")!.replace(site, "");
    },
    /** Presses the button, chooses an account at Google and comes back. */
    google: async (body: unknown, claims: Record<string, unknown> = sam) => {
      const { url } = await (await visit.start(body)).json();
      const query = new URL(url).searchParams;
      return visit.callback({
        state: query.get("state")!,
        code: codeFor(claims, query.get("code_challenge")),
      });
    },
    user: async () =>
      (await auth.api.getSession({ headers: new Headers(headers()) }))?.user,
  };
  return visit;
}

const emails = (kind: string) => sent.filter((item) => item.kind === kind);

beforeEach(async () => {
  await db.execute(
    sql`TRUNCATE "user", rate_limit, request_limits, verification, places CASCADE`,
  );
  sent.length = 0;
});
afterAll(() => pool.end());

describe("starting", () => {
  it("sends people to Google without their details", async () => {
    const visit = visitor();
    const response = await visit.start({ details: parent });
    const url = new URL((await response.json()).url);
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("redirect_uri")).toBe(
      `${site}/api/auth/callback/google`,
    );
    expect(url.searchParams.get("scope")).toBe("email profile openid");
    for (const text of [url.href, [...visit.jar.values()].join()]) {
      expect(text).not.toContain("Didsbury");
    }
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
  });

  it.each([
    ["an admin", { details: { ...parent, accountType: "admin" } }],
    ["a role", { details: { ...parent, role: "admin" } }],
    ["unticked boxes", { details: { ...parent, terms: false } }],
  ])("refuses details with %s", async (_, body) => {
    expect((await visitor().start(body)).status).toBe(400);
  });

  it("says so when Google is not set up", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    const response = await visitor().start({});
    vi.unstubAllEnvs();
    expect(response.status).toBe(503);
    expect((await response.json()).message).toContain("not available");
  });

  it("limits how often one visitor can try", async () => {
    for (let i = 0; i < 20; i++) await visitor().start({});
    expect((await visitor().start({})).status).toBe(429);
  });
});

describe("signing up from the last step", () => {
  it("makes a verified account with its profile, and signs them in", async () => {
    const visit = visitor();
    const details = detailsOf(tutorInput);
    expect(await visit.google({ details })).toBe("/member");
    expect(await visit.user()).toMatchObject({
      name: "Sam",
      email: "sam@example.com",
      emailVerified: true,
      role: "tutor",
    });
    const [row] = await db.select().from(profiles);
    expect(row).toMatchObject({ firstName: "Samira", town: "Didsbury" });
    expect(row.rightToWorkConfirmedAt).toBeInstanceOf(Date);
    const logins = await db.select().from(account);
    expect(logins).toHaveLength(1);
    expect(logins[0]).toMatchObject({
      providerId: "google",
      accountId: "google-sam",
      password: null,
    });
    await vi.waitFor(() => expect(emails("welcome")).toHaveLength(1));
    expect(emails("verify email")).toHaveLength(0);
    // Nothing is kept once it is done.
    expect(await db.$count(verification)).toBe(0);
    expect([...visit.jar.keys()]).not.toContain("tutorseekers.google");
  });

  it("just signs in someone who already has an account", async () => {
    await visitor().google({ details: parent });
    const again = visitor();
    const details = detailsOf(tutorInput);
    expect(await again.google({ details })).toBe("/member");
    expect((await again.user())?.role).toBe("parent");
    expect(await db.$count(user)).toBe(1);
  });

  it("asks again for a town that is not near the postcode", async () => {
    await db.insert(places).values({
      geonameId: 5,
      name: "Far Away",
      label: "Far Away",
      asciiName: "Far Away",
      countryCode: "GB",
      featureCode: "PPL",
      location: { latitude: 57, longitude: -4 },
    });
    const visit = visitor();
    const details = { ...parent, placeId: 5 };
    expect(await visit.google({ details })).toBe("/sign-up?google=town");
    expect((await visit.finish({ details })).status).toBe(422);
    expect(await db.$count(user)).toBe(0);
    expect((await visit.finish({ details: parent })).status).toBe(200);
    expect(await visit.user()).toBeTruthy();
  });
});

describe("signing in", () => {
  it("sends someone with no account to sign up, then finishes", async () => {
    const visit = visitor();
    expect(await visit.google({ next: "/places" })).toBe(
      "/sign-up?google=register",
    );
    expect(await db.$count(user)).toBe(0);
    expect(await visit.user()).toBeUndefined();

    const admin = { details: { ...parent, accountType: "admin" } };
    expect((await visit.finish(admin)).status).toBe(400);
    const done = await visit.finish({ details: parent });
    expect(await done.json()).toEqual({ url: "/places" });
    expect((await visit.user())?.email).toBe("sam@example.com");

    const later = visitor();
    expect(await later.google({ next: "/places" })).toBe("/places");
    expect((await later.user())?.email).toBe("sam@example.com");
    // The pass from Google works once.
    expect((await visit.finish({ details: parent })).status).toBe(401);
  });

  it("links a verified password account with the same address", async () => {
    await createAccount(parentInput);
    await db.update(user).set({ emailVerified: true });
    const visit = visitor();
    expect(await visit.google({})).toBe("/member");
    expect((await visit.user())?.email).toBe(parentInput.email);
    const logins = await db.select().from(account);
    expect(logins.map((login) => login.providerId).sort()).toEqual([
      "credential",
      "google",
    ]);
  });

  it("does not link an unverified account, which someone else may have made", async () => {
    await createAccount(parentInput);
    for (const body of [{}, { details: parent }]) {
      const visit = visitor();
      expect(await visit.google(body)).toBe("/sign-in?google=not-linked");
      expect(await visit.user()).toBeUndefined();
    }
    const [row] = await db.select().from(user);
    expect(row.emailVerified).toBe(false);
    expect(await db.$count(account)).toBe(1);
  });

  it("keeps suspended people out", async () => {
    await visitor().google({ details: parent });
    await db
      .update(user)
      .set({ banned: true })
      .where(eq(user.email, "sam@example.com"));
    const visit = visitor();
    expect(await visit.google({})).toBe("/sign-in?google=suspended");
    expect(await visit.user()).toBeUndefined();
  });

  it("only returns to pages of ours", async () => {
    await visitor().google({ details: parent });
    const next = "https://evil.example.com";
    expect(await visitor().google({ next })).toBe("/member");
  });
});

describe("answers that cannot be trusted", () => {
  const failed = "/sign-in?google=failed&next=/member";

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it.each([
    ["an unverified address", { ...sam, email_verified: false }],
    ["a token for another site", { ...sam, aud: "someone-else" }],
  ])("refuses %s", async (_, claims) => {
    expect(await visitor().google({}, claims)).toBe(failed);
    expect(await db.$count(user)).toBe(0);
  });

  it("refuses an answer this browser did not ask for", async () => {
    const attacker = visitor();
    const { url } = await (await attacker.start({})).json();
    const query = new URL(url).searchParams;
    const answer = {
      state: query.get("state")!,
      code: codeFor(sam, query.get("code_challenge")),
    };
    expect(await visitor().callback(answer)).toBe(failed);
    const victim = visitor();
    await victim.start({});
    expect(await victim.callback(answer)).toBe(failed);
    expect(await victim.callback({ ...answer, state: "" })).toBe(failed);
  });

  it("refuses the same answer twice", async () => {
    const visit = visitor();
    const { url } = await (await visit.start({})).json();
    const query = new URL(url).searchParams;
    const answer = {
      state: query.get("state")!,
      code: codeFor(sam, query.get("code_challenge")),
    };
    expect(await visit.callback(answer)).toBe("/sign-up?google=register");
    expect(await visit.callback(answer)).toBe(failed);
  });

  it("forgets everything after half an hour", async () => {
    const visit = visitor();
    await visit.google({});
    await db.update(verification).set({ expiresAt: new Date(0) });
    expect((await visit.finish({ details: parent })).status).toBe(401);
    await visitor().start({});
    expect(await db.$count(verification)).toBe(1);
  });

  it("closes Better Auth's own Google endpoints", async () => {
    for (const path of ["sign-in/social", "link-social"]) {
      const response = await auth.handler(
        new Request(`${site}/api/auth/${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: site },
          body: JSON.stringify({ provider: "google" }),
        }),
      );
      expect(response.status).toBe(404);
    }
  });
});
