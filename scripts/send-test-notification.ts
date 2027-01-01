/** Sends someone a made-up notification, to check that live ones arrive. */
import { pool } from "@/db";
import { notify } from "@/lib/notifications";
import { serverSettings } from "@/lib/realtime/settings";
import { findUserByEmail } from "@/lib/sign-up/create-account";

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Usage: npm run notify:test -- user@example.com");
  const user = await findUserByEmail(email);
  if (!user) throw new Error("No account uses that email address");
  await notify({
    userId: user.id,
    kind: "message",
    title: "Test notification",
    body: "If this appeared without reloading the page, it works.",
  });
  console.log(
    serverSettings()
      ? "Saved. It should appear at once on their open pages."
      : "Saved, but live notifications are off: the SOKETI_ settings are missing.",
  );
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
