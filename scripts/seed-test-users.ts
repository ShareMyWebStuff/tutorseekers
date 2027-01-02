/** Adds 300 made-up people, for trying the site. Never on production. */
import { pool } from "@/db";
import { appEnv } from "@/lib/env";
import { saveTestUsers, TEST_PASSWORD } from "@/lib/test-users/save";

async function main() {
  // Everyone can read their password in this repository.
  if (appEnv() === "production") {
    throw new Error("Made-up users are never added to production.");
  }
  const { total, hasPlaces, hasFiles } = await saveTestUsers();
  console.log(
    `${total} made-up users are ready: tutor1 to tutor100, then parent and student, all @example.com.`,
  );
  console.log(`Their password is ${TEST_PASSWORD}`);
  if (!hasPlaces) {
    console.warn(
      "Their towns are not in the database, so searching by location will not find them. Run the GeoNames import, then this again.",
    );
  }
  if (!hasFiles) {
    console.warn(
      "File storage is not set up, so they have no photos or DBS certificates.",
    );
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
