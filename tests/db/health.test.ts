import { afterAll, afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { db, pool } from "@/db";

vi.mock("next/server", () => ({ connection: async () => {} }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(() => pool.end());

it("is healthy when the database answers", async () => {
  vi.stubEnv("APP_URL", "http://localhost:3000");
  expect((await GET()).status).toBe(200);
});

it("is unhealthy without the database or a setting, but does not say why", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("APP_URL", "");
  const missing = await GET();
  expect(missing.status).toBe(503);
  expect(await missing.json()).toEqual({ status: "unavailable" });

  vi.stubEnv("APP_URL", "http://localhost:3000");
  vi.spyOn(db, "execute").mockRejectedValue(new Error("no database"));
  expect((await GET()).status).toBe(503);
});
