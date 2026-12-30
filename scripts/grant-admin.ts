import { pool } from "@/db";
import { grantAdmin } from "@/lib/grant-admin";

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Usage: npm run admin:grant -- user@example.com");
  await grantAdmin(email);
  console.log("Done. That account is now an admin.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
