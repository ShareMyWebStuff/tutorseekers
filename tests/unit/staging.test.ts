import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { missingSettings } from "@/lib/env";
import { config, proxy } from "@/proxy";

const visit = (password?: string) =>
  proxy(
    new NextRequest("https://staging.example.com/", {
      headers: password
        ? { authorization: `Basic ${btoa(`anyone:${password}`)}` }
        : {},
    }),
  );

beforeEach(() => {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("STAGING_PASSWORD", "open:sesame");
});
afterEach(() => vi.unstubAllEnvs());

it("asks for a password on staging, and hides it from search engines", () => {
  expect(visit().status).toBe(401);
  expect(visit("wrong").status).toBe(401);
  expect(visit().headers.get("www-authenticate")).toContain("Basic");
  expect(visit("open:sesame").status).toBe(200);
  for (const response of [visit(), visit("open:sesame")]) {
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
  }
});

it("stays shut when no password is set", () => {
  vi.stubEnv("STAGING_PASSWORD", "");
  expect(visit().status).toBe(401);
  expect(visit("anything").status).toBe(401);
});

it("leaves production open", () => {
  vi.stubEnv("APP_ENV", "production");
  expect(visit().status).toBe(200);
  expect(visit().headers.has("x-robots-tag")).toBe(false);
});

it("only skips the health check, uploads and public images", () => {
  const covered = (path: string) =>
    new RegExp(`^${config.matcher[0]}$`).test(path);
  expect(covered("/api/health")).toBe(false);
  expect(covered("/images/logo.png")).toBe(false);
  expect(covered("/images/blog/maths.jpg")).toBe(false);
  expect(covered("/api/profile/upload/video")).toBe(false);
  for (const path of [
    "/",
    "/api/media/1",
    "/api/profile/about",
    "/api/places",
    "/api/healthy",
    "/_next/image",
  ]) {
    expect(covered(path)).toBe(true);
  }
});

it("lists the settings a deployed site still needs", () => {
  vi.stubEnv("DATABASE_URL", "postgres://example");
  vi.stubEnv("APP_URL", "https://staging.example.com");
  for (const name of ["BETTER_AUTH_SECRET", "RESEND_API_KEY", "EMAIL_FROM"]) {
    vi.stubEnv(name, "");
  }
  vi.stubEnv("EMAIL_OVERRIDE_TO", "");
  expect(missingSettings()).toEqual([
    "BETTER_AUTH_SECRET",
    "RESEND_API_KEY",
    "EMAIL_FROM",
    "EMAIL_OVERRIDE_TO",
  ]);
});
