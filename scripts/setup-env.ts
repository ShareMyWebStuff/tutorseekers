/** Writes a local .env with working values. Never overwrites an existing one. */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env already exists, so it was left alone.");
} else {
  const values: Record<string, string> = {
    APP_ENV: "local",
    APP_URL: "http://localhost:3000",
    DATABASE_URL:
      "postgres://tutorseekers:tutorseekers@localhost:5433/tutorseekers",
    BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  };
  const text = readFileSync(".env.example", "utf8").replace(
    /^(\w+)=$/gm,
    (_, name: string) => `${name}=${values[name] ?? ""}`,
  );
  writeFileSync(".env", text, { mode: 0o600 });
  console.log("Created .env for local development.");
}
