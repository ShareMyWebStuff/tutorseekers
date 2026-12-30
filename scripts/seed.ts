import { db, pool } from "@/db";
import { seed } from "@/db/seed";

seed(db)
  .then(
    (changed) => console.log(`Seed finished: ${changed} rows changed.`),
    (error: unknown) => {
      console.error("Seed failed:", error);
      process.exitCode = 1;
    },
  )
  .finally(() => pool.end());
