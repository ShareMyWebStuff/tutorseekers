import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { realtimeConnection } from "@/lib/realtime/settings";
import { proxy } from "@/proxy";

beforeEach(() => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("SOKETI_APP_ID", "tutorseekers");
  vi.stubEnv("SOKETI_APP_KEY", "the-key");
  vi.stubEnv("SOKETI_APP_SECRET", "the-secret");
  vi.stubEnv("SOKETI_URL", "http://soketi.railway.internal:6001");
  vi.stubEnv("SOKETI_PUBLIC_URL", "https://live.example.com");
});
afterEach(() => vi.unstubAllEnvs());

const policy = () =>
  proxy(new NextRequest("https://example.com/")).headers.get(
    "content-security-policy",
  );

it("tells browsers the public address, and never the secret", () => {
  expect(realtimeConnection()).toEqual({
    key: "the-key",
    host: "live.example.com",
    port: 443,
    secure: true,
  });
});

it("lets pages connect to Soketi and nowhere else", () => {
  expect(policy()).toContain(
    "connect-src 'self' wss://live.example.com:443; object-src 'none'",
  );
});

it.each([
  ["SOKETI_APP_SECRET", ""],
  ["SOKETI_URL", ""],
  ["SOKETI_PUBLIC_URL", ""],
  // What Railway gives before Soketi has an address.
  ["SOKETI_PUBLIC_URL", "https://"],
  ["SOKETI_PUBLIC_URL", "javascript:alert(1)"],
])("switches off when %s is %j", (name, value) => {
  vi.stubEnv(name, value);
  expect(realtimeConnection()).toBeNull();
  expect(policy()).toContain("default-src 'self'");
  expect(policy()).not.toContain("connect-src");
});
