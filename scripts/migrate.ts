import { runMigrations } from "@/db/migrate";
import { requireEnv } from "@/lib/env";

runMigrations(requireEnv("DATABASE_URL")).then(
  () => console.log("Database is up to date."),
  (error: unknown) => {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  },
);
