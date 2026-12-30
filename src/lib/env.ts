/** Settings from environment variables, checked when they are first needed. */

export type AppEnv = "local" | "staging" | "production";

export function appEnv(): AppEnv {
  const value = process.env.APP_ENV;
  if (value === "local" || value === "staging" || value === "production") {
    return value;
  }
  // `next build` runs before the settings exist. A deployed service without
  // APP_ENV must stop, rather than quietly use the relaxed local rules.
  if (isBuild() || (!value && !process.env.RAILWAY_ENVIRONMENT_NAME)) {
    return "local";
  }
  throw new Error("APP_ENV must be local, staging or production");
}

function isBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (isBuild()) return `missing-${name}-during-build-only-placeholder`;
  throw new Error(
    `${name} is not set. Run "npm run setup" locally, or see docs/deployment.md.`,
  );
}

export function appUrl(): string {
  if (isBuild() && !process.env.APP_URL) return "http://localhost:3000";
  return requireEnv("APP_URL").replace(/\/+$/, "");
}

/** The settings this environment needs but does not have. */
export function missingSettings(): string[] {
  const needed = ["APP_URL", "DATABASE_URL", "BETTER_AUTH_SECRET"];
  const environment = appEnv();
  if (environment !== "local") needed.push("RESEND_API_KEY", "EMAIL_FROM");
  if (environment === "staging") {
    needed.push("EMAIL_OVERRIDE_TO", "STAGING_PASSWORD");
  }
  return needed.filter((name) => !process.env[name]?.trim());
}
