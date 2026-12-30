import { setupBuckets } from "@/lib/buckets";

/** npm run buckets:setup -- staging */
async function main() {
  const [environment] = process.argv.slice(2);
  if (environment !== "staging" && environment !== "production") {
    throw new Error("Say which environment: staging or production");
  }
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = process.env;
  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN) {
    throw new Error(
      "Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN. See docs/deployment.md.",
    );
  }
  await setupBuckets({
    environment,
    accountId: CLOUDFLARE_ACCOUNT_ID,
    token: CLOUDFLARE_API_TOKEN,
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
