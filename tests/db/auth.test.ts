import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as signUpRoute } from "@/app/api/sign-up/route";
import { db, pool } from "@/db";
import { account, places, profiles, session, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { grantAdmin } from "@/lib/grant-admin";
import { parentInput, studentInput, tutorInput } from "../sign-up-fixture";

type Sent = {
  kind: string;
  to: string;
  content: { props: Record<string, string> };
};
const sent = vi.hoisted(() => [] as Sent[]);
vi.mock("@/lib/email/send", () => ({
  sendEmail: async (email: Sent) => sent.push(email),
}));

const site = "http://localhost:3000";

const signUp = (body: unknown) =>
  signUpRoute(
    new Request(`${site}/api/sign-up`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

const post = (path: string, body: object, cookie = "") =>
  auth.handler(
    new Request(`${site}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: site, cookie },
      body: JSON.stringify(body),
    }),
  );

const signIn = (email: string, password: string) =>
  post("/sign-in/email", { email, password });

/** Waits for an email, as they are sent in the background. */
async function email(kind: string): Promise<Sent> {
  return vi.waitFor(
    () => {
      const index = sent.findIndex((item) => item.kind === kind);
      if (index < 0) throw new Error(`No "${kind}" email`);
      return sent.splice(index, 1)[0];
    },
    { timeout: 3000 },
  );
}

const follow = (url: string) => auth.handler(new Request(url));

async function verified(input = parentInput) {
  await signUp(input);
  await follow((await email("verify email")).content.props.url);
  await email("welcome");
}

beforeEach(async () => {
  await db.execute(
    sql`TRUNCATE "user", rate_limit, request_limits, verification, places CASCADE`,
  );
  sent.length = 0;
});
afterAll(() => pool.end());

describe("sign-up", () => {
  it("creates an unverified account with its profile", async () => {
    expect((await signUp(tutorInput)).status).toBe(200);
    const [row] = await db
      .select()
      .from(user)
      .innerJoin(profiles, eq(profiles.userId, user.id));
    expect(row.user).toMatchObject({ role: "tutor", emailVerified: false });
    expect(row.profiles).toMatchObject({
      firstName: "Samira",
      postcode: "M20 2RN",
      placeId: null,
      town: "Didsbury",
    });
    expect(row.profiles.rightToWorkConfirmedAt).toBeInstanceOf(Date);
    const [login] = await db.select().from(account);
    expect(login.password).not.toContain(tutorInput.password);
  });

  it("gives a student their own role and welcome email", async () => {
    expect((await signUp(studentInput)).status).toBe(200);
    expect((await db.select().from(user))[0].role).toBe("student");
    await follow((await email("verify email")).content.props.url);
    expect((await email("welcome")).content.props.role).toBe("student");
  });

  it.each([
    ["accountType", { ...parentInput, accountType: "admin" }],
    ["role", { ...parentInput, role: "admin" }],
  ])("rejects a request asking for admin through %s", async (_, body) => {
    expect((await signUp(body)).status).toBe(400);
    expect(await db.$count(user)).toBe(0);
  });

  it("closes Better Auth's own sign-up and profile endpoints", async () => {
    const body = { ...parentInput, name: "Sam", role: "admin" };
    expect((await post("/sign-up/email", body)).status).toBe(404);
    expect((await post("/update-user", { role: "admin" })).status).toBe(404);
    expect(await db.$count(user)).toBe(0);
  });

  it("answers the same way for an address that has an account", async () => {
    const first = await signUp(parentInput);
    await email("verify email");
    const second = await signUp({ ...tutorInput, email: parentInput.email });
    expect(second.status).toBe(first.status);
    expect(await second.json()).toEqual(await first.json());
    expect(await db.$count(user)).toBe(1);
    const [row] = await db.select().from(user);
    expect(row.role).toBe("parent");
    expect(sent).toHaveLength(0);
  });

  it("leaves nothing behind if the profile cannot be saved", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    await db.execute(
      sql`ALTER TABLE profiles ADD CONSTRAINT test_break CHECK (town <> 'Breaktown')`,
    );
    try {
      const response = await signUp({ ...parentInput, town: "Breaktown" });
      expect(response.status).toBe(500);
      expect(await db.$count(user)).toBe(0);
      expect(await db.$count(account)).toBe(0);
    } finally {
      await db.execute(sql`ALTER TABLE profiles DROP CONSTRAINT test_break`);
    }
  });

  it("refuses a town that is not near the postcode", async () => {
    await db.insert(places).values({
      geonameId: 5,
      name: "Far Away",
      label: "Far Away",
      asciiName: "Far Away",
      countryCode: "GB",
      featureCode: "PPL",
      location: { latitude: 57, longitude: -4 },
    });
    expect((await signUp({ ...parentInput, placeId: 5 })).status).toBe(422);
    expect(await db.$count(user)).toBe(0);
  });

  it("limits how often one visitor can try", async () => {
    for (let i = 0; i < 10; i++) await signUp({});
    expect((await signUp(parentInput)).status).toBe(429);
  });
});

describe("verification", () => {
  it("blocks sign-in until the email is verified, then welcomes them", async () => {
    await signUp(tutorInput);
    const { email: address, password } = tutorInput;
    const early = await signIn(address, password);
    expect(early.status).toBe(403);
    expect((await early.json()).code).toBe("EMAIL_NOT_VERIFIED");

    const link = (await email("verify email")).content.props.url;
    const response = await follow(link);
    expect(response.headers.get("location")).toBe(
      "/verify-email?status=verified",
    );
    expect((await email("welcome")).content.props.role).toBe("tutor");
    expect((await signIn(address, password)).status).toBe(200);
  });

  it("sends another link, but does not say which addresses exist", async () => {
    await signUp(parentInput);
    await email("verify email");
    const known = await post("/send-verification-email", {
      email: parentInput.email,
    });
    await email("verify email");
    const unknown = await post("/send-verification-email", {
      email: "nobody@example.com",
    });
    expect(unknown.status).toBe(known.status);
    expect(await unknown.json()).toEqual(await known.json());
    expect(sent).toHaveLength(0);
  });

  it("refuses a changed token", async () => {
    const response = await follow(
      `${site}/api/auth/verify-email?token=nonsense&callbackURL=/verify-email`,
    );
    expect(response.headers.get("location")).toContain("error=INVALID_TOKEN");
  });
});

describe("password reset", () => {
  it("changes the password once, signs out everywhere and confirms", async () => {
    await verified();
    const { email: address, password } = parentInput;
    await signIn(address, password);
    expect(await db.$count(session)).toBe(1);

    await post("/request-password-reset", {
      email: address,
      redirectTo: "/reset-password",
    });
    const landing = await follow(
      (await email("reset password")).content.props.url,
    );
    const token = new URL(
      landing.headers.get("location")!,
      site,
    ).searchParams.get("token");

    const short = await post("/reset-password", {
      newPassword: "short",
      token,
    });
    expect(short.status).toBe(400);
    const reset = { newPassword: "brand new password", token };
    expect((await post("/reset-password", reset)).status).toBe(200);
    await email("password changed");
    expect(await db.$count(session)).toBe(0);
    expect((await signIn(address, password)).status).toBe(401);
    expect((await signIn(address, reset.newPassword)).status).toBe(200);
    expect((await post("/reset-password", reset)).status).toBe(400);
  });

  it("does not say whether an address has an account", async () => {
    await verified();
    const ask = async (address: string) => {
      const response = await post("/request-password-reset", {
        email: address,
        redirectTo: "/reset-password",
      });
      return [response.status, await response.json()];
    };
    expect(await ask("nobody@example.com")).toEqual(
      await ask(parentInput.email),
    );
  });
});

it("changes an email only after both addresses confirm, with no second welcome", async () => {
  await verified();
  const { email: address, password } = parentInput;
  const cookie = (await signIn(address, password)).headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  await post("/change-email", { newEmail: "new@example.com" }, cookie);

  const confirm = await email("change email");
  expect(confirm.to).toBe(address);
  await follow(confirm.content.props.url);
  expect((await db.select().from(user))[0].email).toBe(address);

  const verify = await email("verify email");
  expect(verify.to).toBe("new@example.com");
  await follow(verify.content.props.url);
  expect((await db.select().from(user))[0].email).toBe("new@example.com");
  expect(sent).toHaveLength(0);
});

it("keeps sign-in limits in the database", async () => {
  for (let i = 0; i < 10; i++) await signIn("nobody@example.com", "wrong");
  expect((await signIn("nobody@example.com", "wrong")).status).toBe(429);
  const { rows } = await db.execute(
    sql`SELECT count(*)::int AS n FROM rate_limit`,
  );
  expect(rows[0].n).toBeGreaterThan(0);
});

describe("admins", () => {
  it("needs an existing, verified account", async () => {
    await expect(grantAdmin("nobody@example.com")).rejects.toThrow(
      "No account",
    );
    await signUp(parentInput);
    await expect(grantAdmin(parentInput.email)).rejects.toThrow("not verified");
    await follow((await email("verify email")).content.props.url);
    await grantAdmin("SAM@example.com");
    expect((await db.select().from(user))[0].role).toBe("admin");
  });

  it("cannot make other admins through the web", async () => {
    await verified();
    await grantAdmin(parentInput.email);
    const [{ id }] = await db.select().from(user);
    const cookie = (
      await signIn(parentInput.email, parentInput.password)
    ).headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const body = { userId: id, role: "admin" };
    expect((await post("/admin/set-role", body, cookie)).status).toBe(403);
    const create = {
      ...body,
      email: "x@example.com",
      name: "X",
      password: "12345678",
    };
    expect((await post("/admin/create-user", create, cookie)).status).toBe(403);
  });
});
