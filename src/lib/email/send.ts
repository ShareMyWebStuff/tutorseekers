import type { ReactElement } from "react";
import { render, toPlainText } from "react-email";
import { Resend } from "resend";
import { appEnv, requireEnv } from "@/lib/env";

type Email = {
  /** A name for the logs. Never put personal details here. */
  kind: string;
  to: string;
  subject: string;
  content: ReactElement;
};

/**
 * Sends one email. It never throws, so a failed email cannot break a sign-up;
 * people can ask for another. Failures are logged without the address or links.
 */
export async function sendEmail(email: Email): Promise<boolean> {
  try {
    await deliver(email);
    return true;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    console.error(`Email "${email.kind}" was not sent: ${reason}`);
    return false;
  }
}

async function deliver({ to, subject, content }: Email): Promise<void> {
  const environment = appEnv();
  const html = await render(content);
  const text = toPlainText(html);
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey && environment === "local") {
    console.log(`\n--- Email to ${to}: ${subject} ---\n${text}\n--- End ---\n`);
    return;
  }

  const live = environment === "production";
  const { error } = await new Resend(requireEnv("RESEND_API_KEY")).emails.send({
    from: requireEnv("EMAIL_FROM"),
    to: live ? to : requireEnv("EMAIL_OVERRIDE_TO"),
    subject: live ? subject : `[For ${to}] ${subject}`,
    html,
    text,
  });
  // Resend's message can repeat the address, so only its error name is kept.
  if (error) throw new Error(`Resend: ${error.name}`);
}
