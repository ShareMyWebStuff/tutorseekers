/**
 * Stands in for Google's servers, which the tests must not call. It signs real
 * tokens with its own key, so the site's checks all still run. The browser
 * tests load this file into the site with `--import`.
 */
import { createHash } from "node:crypto";
import { exportJWK, generateKeyPair, SignJWT } from "jose";

export const clientId = "test-client";
export const clientSecret = "test-secret";

/**
 * The code Google would send back for a person. `challenge` comes from the
 * address the site sent them to.
 * @param {Record<string, unknown>} claims
 * @param {string | null} challenge
 */
export const codeFor = (claims, challenge) =>
  Buffer.from(JSON.stringify({ claims, challenge })).toString("base64url");

const keyPair = generateKeyPair("RS256");
const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  if (request.url === "https://www.googleapis.com/oauth2/v3/certs") {
    const key = await exportJWK((await keyPair).publicKey);
    return Response.json({ keys: [{ ...key, kid: "test", alg: "RS256" }] });
  }
  if (request.url !== "https://oauth2.googleapis.com/token") {
    return realFetch(input, init);
  }
  const form = new URLSearchParams(await request.text());
  const { claims, challenge } = JSON.parse(
    Buffer.from(form.get("code") ?? "", "base64url").toString(),
  );
  const given = createHash("sha256")
    .update(form.get("code_verifier") ?? "")
    .digest("base64url");
  const trusted =
    form.get("client_id") === clientId &&
    form.get("client_secret") === clientSecret;
  if (given !== challenge || !trusted) {
    return Response.json({ error: "invalid_grant" }, { status: 400 });
  }
  const idToken = await new SignJWT({ email_verified: true, ...claims })
    .setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer("https://accounts.google.com")
    .setAudience(String(claims.aud ?? clientId))
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign((await keyPair).privateKey);
  return Response.json({
    access_token: "fake",
    token_type: "Bearer",
    expires_in: 3600,
    id_token: idToken,
  });
};
