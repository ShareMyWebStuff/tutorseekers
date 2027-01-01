import { google, verifyGoogleIdToken } from "better-auth/social-providers";
import { appUrl } from "@/lib/env";

/** Who Google says someone is. */
export type GoogleIdentity = {
  /** Proves it to Better Auth. Google's lasts for an hour. */
  idToken: string;
  /** Google's own ID for them, which never changes. */
  accountId: string;
  email: string;
  firstName: string;
  lastName: string;
};

/** Null until both settings exist, and then Google is simply unavailable. */
export function googleSettings() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** This exact address must be listed in Google's console. */
const redirectURI = () => `${appUrl()}/api/auth/callback/google`;

function provider() {
  const settings = googleSettings();
  if (!settings) throw new Error("Google is not set up");
  return google({
    ...settings,
    prompt: "select_account",
    includeGrantedScopes: false,
  });
}

/** Google's page for choosing an account. */
export const googlePage = (request: { state: string; codeVerifier: string }) =>
  provider().createAuthorizationURL({ ...request, redirectURI: redirectURI() });

/** Swaps the code Google sent back for a checked identity. */
export async function readIdentity(
  code: string,
  codeVerifier: string,
): Promise<GoogleIdentity> {
  const { options, validateAuthorizationCode } = provider();
  const tokens = await validateAuthorizationCode({
    code,
    codeVerifier,
    redirectURI: redirectURI(),
  });
  const idToken = tokens?.idToken;
  const claims =
    idToken &&
    (await verifyGoogleIdToken({
      token: idToken,
      audience: options.clientId as string,
    }));
  if (!claims) throw new Error("Google's answer could not be checked");
  const text = (name: string) => {
    const value = claims[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const email = text("email").toLowerCase();
  if (!claims.sub || !email || claims.email_verified !== true) {
    throw new Error("Google has not verified this email address");
  }
  return {
    idToken,
    accountId: claims.sub,
    email,
    firstName: text("given_name") || text("name"),
    lastName: text("family_name"),
  };
}
