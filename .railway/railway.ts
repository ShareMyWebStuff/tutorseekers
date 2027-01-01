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

  // Sends live notifications to open browsers. It keeps nothing, so it needs no
  // volume. One copy only: several would need Redis to share messages.
  const soketi = service("soketi", {
    // The same version as compose.yaml and verify.yml.
    source: image("quay.io/soketi/soketi:1.6.1-16-debian"),
    healthcheck: "/ready",
    healthcheckTimeout: 60,
    replicas: { [region]: 1 },
    env: {
      // PORT tells Railway where to send visitors. Soketi reads its own.
      PORT: "6001",
      SOKETI_PORT: "6001",
      // Not "::", which Railway suggests. Where there is no IPv6, Soketi then
      // says it is running but never answers.
      SOKETI_HOST: "0.0.0.0",
      SOKETI_DEFAULT_APP_ID: "tutorseekers",
      // Browsers are told the key. Only the secret can send or let anyone in.
      SOKETI_DEFAULT_APP_KEY: `tutorseekers-${environment}`,
      SOKETI_DEFAULT_APP_SECRET: { generator: "${{secret(48)}}" },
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
      SOKETI_APP_ID: soketi.env.SOKETI_DEFAULT_APP_ID,
      SOKETI_APP_KEY: soketi.env.SOKETI_DEFAULT_APP_KEY,
      SOKETI_APP_SECRET: soketi.env.SOKETI_DEFAULT_APP_SECRET,
      // The site sends over the private network. Browsers use the public address.
      SOKETI_URL: `http://${soketi.env.RAILWAY_PRIVATE_DOMAIN}:6001`,
      SOKETI_PUBLIC_URL: `https://${soketi.env.RAILWAY_PUBLIC_DOMAIN}`,
      RESEND_API_KEY: preserve(),
      EMAIL_FROM: preserve(),
      GOOGLE_CLIENT_ID: preserve(),
      GOOGLE_CLIENT_SECRET: preserve(),
      R2_ACCOUNT_ID: preserve(),
      R2_ACCESS_KEY_ID: preserve(),
      R2_SECRET_ACCESS_KEY: preserve(),
      ...(environment === "staging"
        ? { EMAIL_OVERRIDE_TO: preserve(), STAGING_PASSWORD: preserve() }
        : {}),
    },
  });

  return project("tutorseekers", { resources: [database, soketi, web] });
});
