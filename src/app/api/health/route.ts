import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { missingSettings } from "@/lib/env";

/** Railway only switches to a new version once this answers 200. */
export async function GET() {
  await connection();
  try {
    const missing = missingSettings();
    if (missing.length) throw new Error(`Not set: ${missing.join(", ")}`);
    await db.execute(sql`SELECT PostGIS_Version()`);
    return Response.json({ status: "ok" });
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    console.error(
      "Health check failed:",
      cause instanceof Error ? cause.message : "unknown error",
    );
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
