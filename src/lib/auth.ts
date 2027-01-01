import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { decodeJwt } from "jose";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  sendChangeEmail,
  sendPasswordChangedEmail,
  sendResetPasswordEmail,
  sendVerifyEmail,
  sendWelcomeEmail,
} from "@/lib/email/auth-emails";
import { appUrl, requireEnv } from "@/lib/env";
import { googleSettings } from "@/lib/google/provider";
import { accessControl, roles } from "@/lib/roles";
import { isAccountType } from "@/lib/sign-up/schema";

const HOUR = 60 * 60;
const google = googleSettings();

/** Railway puts the visitor's address here. */
export const IP_HEADER = "x-real-ip";

export const auth = betterAuth({
  appName: "TutorSeekers",
  baseURL: appUrl(),
  secret: requireEnv("BETTER_AUTH_SECRET"),
  database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
  // Better Auth's messages can include email addresses, so keep only problems.
  logger: { level: "warn" },
  // Accounts are only made by our own sign-up, which also saves the profile.
  // Google is reached through our own routes, which use these on the server.
  disabledPaths: [
    "/sign-up/email",
    "/update-user",
    "/sign-in/social",
    "/link-social",
  ],
  socialProviders: google ? { google: { ...google, disableSignUp: true } } : {},
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: HOUR,
    revokeSessionsOnPasswordReset: true,
    // Emails are not awaited: the wait would show which addresses exist.
    sendResetPassword: async ({ user, url }) => {
      void sendResetPasswordEmail(user, url);
    },
    onPasswordReset: async ({ user }) => {
      void sendPasswordChangedEmail(user);
    },
  },
  emailVerification: {
    expiresIn: 24 * HOUR,
    sendVerificationEmail: async ({ user, url }) => {
      void sendVerifyEmail(user, url);
    },
    afterEmailVerification: async (user, request) => {
      // This also runs when an existing user verifies a new address.
      if (isEmailChange(request)) return;
      const role = (user as { role?: string | null }).role;
      void sendWelcomeEmail(user, isAccountType(role) ? role : "parent");
    },
  },
  user: {
    changeEmail: {
      enabled: true,
      sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
        void sendChangeEmail(user, newEmail, url);
      },
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
      "/change-email": { window: 60, max: 3 },
    },
  },
  advanced: { ipAddress: { ipAddressHeaders: [IP_HEADER] } },
  plugins: [admin({ ac: accessControl, roles, defaultRole: "parent" })],
});

/** Better Auth has already checked the token by the time this is called. */
function isEmailChange(request: Request | undefined): boolean {
  const token = request && new URL(request.url).searchParams.get("token");
  return Boolean(token && decodeJwt(token).updateTo);
}
