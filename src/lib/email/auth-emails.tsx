import ChangeEmail from "@/emails/change-email";
import PasswordChangedEmail from "@/emails/password-changed";
import ResetPasswordEmail from "@/emails/reset-password";
import VerifyEmail from "@/emails/verify-email";
import WelcomeEmail from "@/emails/welcome";
import { appUrl } from "@/lib/env";
import type { AccountType } from "@/lib/sign-up/schema";
import { sendEmail } from "./send";

type Recipient = { email: string; name: string };

export const sendVerifyEmail = (user: Recipient, url: string) =>
  sendEmail({
    kind: "verify email",
    to: user.email,
    subject: "Please verify your TutorSeekers email address",
    content: <VerifyEmail siteUrl={appUrl()} name={user.name} url={url} />,
  });

export const sendWelcomeEmail = (user: Recipient, role: AccountType) =>
  sendEmail({
    kind: "welcome",
    to: user.email,
    subject: "Welcome to TutorSeekers | Your account is ready",
    content: <WelcomeEmail siteUrl={appUrl()} name={user.name} role={role} />,
  });

export const sendResetPasswordEmail = (user: Recipient, url: string) =>
  sendEmail({
    kind: "reset password",
    to: user.email,
    subject: "Your TutorSeekers password reset link",
    content: (
      <ResetPasswordEmail siteUrl={appUrl()} name={user.name} url={url} />
    ),
  });

export const sendPasswordChangedEmail = (user: Recipient) =>
  sendEmail({
    kind: "password changed",
    to: user.email,
    subject: "Your TutorSeekers password was changed",
    content: <PasswordChangedEmail siteUrl={appUrl()} name={user.name} />,
  });

/** Goes to the current address, so only its owner can approve the change. */
export const sendChangeEmail = (
  user: Recipient,
  newEmail: string,
  url: string,
) =>
  sendEmail({
    kind: "change email",
    to: user.email,
    subject: "Confirm your TutorSeekers email change",
    content: (
      <ChangeEmail
        siteUrl={appUrl()}
        name={user.name}
        newEmail={newEmail}
        url={url}
      />
    ),
  });
