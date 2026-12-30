import { afterEach, expect, it, vi } from "vitest";
import { expiryRule, setupBuckets } from "@/lib/buckets";

/** A stand-in for Cloudflare, which remembers buckets and their rules. */
function fakeCloudflare(buckets: Record<string, unknown[]> = {}) {
  const writes: string[] = [];
  const answer = (status: number, result: unknown, message?: string) =>
    Response.json(
      {
        success: status === 200,
        errors: message ? [{ code: 1, message }] : [],
        result,
      },
      { status },
    );
  vi.stubGlobal("fetch", async (input: string, init: RequestInit) => {
    const { method, headers, body } = init;
    expect(headers).toMatchObject({ "cf-r2-jurisdiction": "eu" });
    if ((headers as Record<string, string>).authorization !== "Bearer good") {
      return answer(403, null, "Authentication error");
    }
    const [name, part] = input
      .split("/accounts/abc/r2/buckets")[1]
      .split("/")
      .slice(1);
    if (method !== "GET") writes.push(`${method} ${name ?? ""}`.trim());
    if (method === "POST") {
      buckets[JSON.parse(String(body)).name] = [];
      return answer(200, {});
    }
    if (!buckets[name]) return answer(404, null, "No such bucket");
    if (method === "PUT") buckets[name] = JSON.parse(String(body)).rules;
    return answer(200, part ? { rules: buckets[name] } : { name });
  });
  return { buckets, writes };
}

const run = (token = "good") =>
  setupBuckets({
    environment: "staging",
    accountId: "abc",
    token,
    log: () => {},
  });

afterEach(() => vi.unstubAllGlobals());

it("creates both buckets once, with the 7-day rule for lessons only", async () => {
  const { buckets, writes } = fakeCloudflare();
  await run();
  expect(buckets).toEqual({
    "tutorseekers-staging-photos": [],
    "tutorseekers-staging-recordings": [expiryRule],
  });
  expect(expiryRule.deleteObjectsTransition.condition.maxAge).toBe(604_800);
  expect(writes).toHaveLength(3);
  await run();
  expect(writes).toHaveLength(3);
});

it("keeps rules it did not make, and repairs its own", async () => {
  const other = { id: "other", enabled: true, conditions: { prefix: "tmp/" } };
  const { buckets } = fakeCloudflare({
    "tutorseekers-staging-photos": [other],
    "tutorseekers-staging-recordings": [
      { ...expiryRule, enabled: false },
      other,
    ],
  });
  await run();
  expect(buckets["tutorseekers-staging-photos"]).toEqual([other]);
  expect(buckets["tutorseekers-staging-recordings"]).toEqual([
    other,
    expiryRule,
  ]);
});

it("stops with Cloudflare's reason, without showing the token", async () => {
  fakeCloudflare();
  await expect(run("bad-token")).rejects.toThrow(
    /^(?!.*bad-token).*Authentication error/,
  );
});
