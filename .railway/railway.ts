import {
  defineRailway,
  image,
  preserve,
  project,
  service,
  volume,
} from "railway/iac";

/**
 * Everything on Railway, for both environments. preserve() marks a value that
 * is set in Railway's dashboard and must never be written here.
 */
const region = "europe-west4";
const environments = ["staging", "production"];

/** Railway makes this up once, and keeps it from then on. */
const secret = { generator: "secret(48)" };

export default defineRailway(({ environment }) => {
  if (!environment || !environments.includes(environment)) {
    throw new Error(
      `Name the environment, staging or production. Got: ${environment}`,
    );
  }

  const database = service("database", {
    // The same PostGIS version as compose.yaml and verify.yml.
    source: image("postgis/postgis:17-3.5"),
    replicas: { [region]: 1 },
    volumeMounts: {
      "/var/lib/postgresql/data": volume("database-data", { region }),
    },
    env: {
      POSTGRES_USER: "tutorseekers",
      POSTGRES_DB: "tutorseekers",
      POSTGRES_PASSWORD: secret,
      // A folder inside the volume, because PostgreSQL needs an empty one.
      PGDATA: "/var/lib/postgresql/data/pgdata",
      // Only reachable from inside this Railway environment.
      DATABASE_URL:
        "postgresql://${{POSTGRES_USER}}:${{POSTGRES_PASSWORD}}@${{RAILWAY_PRIVATE_DOMAIN}}:5432/${{POSTGRES_DB}}",
    },
  });

  const web = service("web", {
    // No source: `railway up` sends the code.
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    preDeploy: "npm run db:migrate && npm run db:seed",
    start: "npm start",
    healthcheck: "/api/health",
    healthcheckTimeout: 120,
    replicas: { [region]: 1 },
    env: {
      APP_ENV: environment,
      APP_URL: preserve(),
      DATABASE_URL: database.env.DATABASE_URL,
      BETTER_AUTH_SECRET: secret,
      RESEND_API_KEY: preserve(),
      EMAIL_FROM: preserve(),
      GOOGLE_CLIENT_ID: preserve(),
      GOOGLE_CLIENT_SECRET: preserve(),
      ...(environment === "staging"
        ? { EMAIL_OVERRIDE_TO: preserve(), STAGING_PASSWORD: preserve() }
        : {}),
    },
  });

  return project("tutorseekers", { resources: [database, web] });
});
