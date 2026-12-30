import { z } from "zod";

/**
 * Creates the Cloudflare R2 buckets through Cloudflare's own API. It only ever
 * reads, creates a missing bucket or adds our one expiry rule. It has no code
 * that deletes a bucket or a file.
 */

const API = "https://api.cloudflare.com/client/v4";
const WEEK = 7 * 24 * 60 * 60;

/** Lesson recordings are kept for 7 days. Cloudflare removes them itself. */
export const expiryRule = {
  id: "expire-lessons-after-7-days",
  enabled: true,
  conditions: { prefix: "lessons/" },
  deleteObjectsTransition: { condition: { type: "Age", maxAge: WEEK } },
};

const reply = z.object({
  success: z.boolean(),
  errors: z.array(z.object({ code: z.number(), message: z.string() })),
  result: z.unknown(),
});
const lifecycle = z.object({
  rules: z.array(z.looseObject({ id: z.string() })).optional(),
});
const savedRule = z.object({
  enabled: z.literal(true),
  conditions: z.object({ prefix: z.literal("lessons/") }),
  deleteObjectsTransition: z.object({
    condition: z.object({ type: z.literal("Age"), maxAge: z.literal(WEEK) }),
  }),
});

export async function setupBuckets({
  environment,
  accountId,
  token,
  log = console.log,
}: {
  environment: "staging" | "production";
  accountId: string;
  token: string;
  log?: (message: string) => void;
}): Promise<void> {
  async function call(
    method: "GET" | "POST" | "PUT",
    path = "",
    body?: object,
  ) {
    const response = await fetch(
      `${API}/accounts/${accountId}/r2/buckets${path}`,
      {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
          // Keeps the files in the EU. Needed on every call, not just the first.
          "cf-r2-jurisdiction": "eu",
        },
        body: body && JSON.stringify(body),
      },
    );
    if (response.status === 404 && method === "GET") return null;
    const { data } = reply.safeParse(await response.json().catch(() => null));
    if (!response.ok || !data?.success) {
      const reason = data?.errors.map((e) => `${e.message} (${e.code})`);
      throw new Error(
        `Cloudflare refused ${method} ${path || "/"}: ${reason?.join(", ") || response.status}`,
      );
    }
    return data;
  }

  const photos = `tutorseekers-${environment}-photos`;
  const recordings = `tutorseekers-${environment}-recordings`;
  for (const name of [photos, recordings]) {
    if (await call("GET", `/${name}`)) {
      log(`${name}: already there`);
    } else {
      await call("POST", "", { name });
      log(`${name}: created in the EU`);
    }
  }

  // Saving replaces the whole list, so the other rules are sent back unchanged.
  const path = `/${recordings}/lifecycle`;
  const current = await call("GET", path);
  const rules = current ? (lifecycle.parse(current.result).rules ?? []) : [];
  const ours = rules.find((rule) => rule.id === expiryRule.id);
  if (savedRule.safeParse(ours).success) {
    log(`${recordings}: 7-day expiry for lessons/ already set`);
  } else {
    const others = rules.filter((rule) => rule !== ours);
    await call("PUT", path, { rules: [...others, expiryRule] });
    log(`${recordings}: 7-day expiry set for lessons/`);
  }
}
