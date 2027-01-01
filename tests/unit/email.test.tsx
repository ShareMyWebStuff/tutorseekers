import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { render, toPlainText } from "react-email";
import ChangeEmail from "@/emails/change-email";
import PasswordChangedEmail from "@/emails/password-changed";
import ResetPasswordEmail from "@/emails/reset-password";
import VerifyEmail from "@/emails/verify-email";
import WelcomeEmail from "@/emails/welcome";
import { sendResetPasswordEmail } from "@/lib/email/auth-emails";

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const log = vi.spyOn(console, "log").mockImplementation(() => {});
const logError = vi.spyOn(console, "error").mockImplementation(() => {});
const link = "https://example.com/reset?token=secret";
const user = { name: "Sam", email: "sam@example.com" };

beforeEach(() => {
  vi.stubEnv("APP_URL", "https://example.com");
  vi.stubEnv("EMAIL_FROM", "TutorSeekers <hello@example.com>");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("EMAIL_OVERRIDE_TO", "");
  send.mockResolvedValue({ data: { id: "1" }, error: null });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

const logged = () =>
  JSON.stringify([...log.mock.calls, ...logError.mock.calls]);

it.each([
  [
    "verify",
    <VerifyEmail key="1" {...VerifyEmail.PreviewProps} />,
    "Verify my email",
  ],
  [
    "parent welcome",
    <WelcomeEmail key="2" {...WelcomeEmail.PreviewProps} role="parent" />,
    "Your parent account is now active",
  ],
  [
    "student welcome",
    <WelcomeEmail key="6" {...WelcomeEmail.PreviewProps} role="student" />,
    "Your student account is now active",
  ],
  [
    "tutor welcome",
    <WelcomeEmail key="3" {...WelcomeEmail.PreviewProps} />,
    "Your tutor account is now active",
  ],
  [
    "reset",
    <ResetPasswordEmail key="4" {...ResetPasswordEmail.PreviewProps} />,
    "Reset my password",
  ],
  [
    "password changed",
    <PasswordChangedEmail key="5" {...PasswordChangedEmail.PreviewProps} />,
    "Did not make this change?",
  ],
  [
    "change email",
    <ChangeEmail key="6" {...ChangeEmail.PreviewProps} />,
    "sam.new@example.com",
  ],
])(
  "the %s email has HTML with the logo on navy, and plain text",
  async (_, email, words) => {
    const html = await render(email);
    expect(html).toContain("/images/logo.png");
    expect(html).toContain("background-color:#1c4966");
    expect(html).toContain(words);
    const text = toPlainText(html);
    expect(text).toContain(words);
    expect(text).not.toContain("<");
  },
);

it("prints the email locally when there is no Resend key", async () => {
  vi.stubEnv("APP_ENV", "local");
  expect(await sendResetPasswordEmail(user, link)).toBe(true);
  expect(send).not.toHaveBeenCalled();
  expect(logged()).toContain(link);
});

it("redirects every staging email, naming who it was for", async () => {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("RESEND_API_KEY", "key");
  vi.stubEnv("EMAIL_OVERRIDE_TO", "tester@example.com");
  expect(await sendResetPasswordEmail(user, link)).toBe(true);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: "tester@example.com",
      subject: "[For sam@example.com] Your TutorSeekers password reset link",
      html: expect.stringContaining(link),
      text: expect.stringContaining(link),
    }),
  );
  expect(log).not.toHaveBeenCalled();
});

it("sends nothing from staging without an override address", async () => {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("RESEND_API_KEY", "key");
  expect(await sendResetPasswordEmail(user, link)).toBe(false);
  expect(send).not.toHaveBeenCalled();
});

it.each(["staging", "production"])(
  "never logs links or addresses in %s, even when sending fails",
  async (environment) => {
    vi.stubEnv("APP_ENV", environment);
    vi.stubEnv("EMAIL_OVERRIDE_TO", "tester@example.com");
    expect(await sendResetPasswordEmail(user, link)).toBe(false); // no key

    vi.stubEnv("RESEND_API_KEY", "key");
    send.mockResolvedValue({
      error: { name: "invalid_to", message: `Bad address ${user.email}` },
    });
    expect(await sendResetPasswordEmail(user, link)).toBe(false);
    expect(logged()).toContain("reset password");
    expect(logged()).not.toContain("secret");
    expect(logged()).not.toContain(user.email);
  },
);

it("sends production email to the person themselves", async () => {
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("RESEND_API_KEY", "key");
  vi.stubEnv("EMAIL_OVERRIDE_TO", "tester@example.com");
  await sendResetPasswordEmail(user, link);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: "sam@example.com",
      subject: "Your TutorSeekers password reset link",
    }),
  );
});
