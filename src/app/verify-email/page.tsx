import type { Metadata } from "next";
import Link from "next/link";
import { EmailRequestForm } from "@/components/auth/email-request-form";
import { FormCard } from "@/components/form/form-card";
import { FormMessage } from "@/components/form/form-message";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Verify your email",
  referrer: "no-referrer",
};

export default async function VerifyEmailPage({
  searchParams,
}: PageProps<"/verify-email">) {
  const { status, error } = await searchParams;

  if (!error && status === "verified") {
    return (
      <FormCard title="Email verified">
        <div className="grid gap-5">
          <FormMessage kind="success">
            Thank you. Your email address is verified, so you can sign in.
          </FormMessage>
          <Link href="/sign-in" className={buttonVariants()}>
            Sign in
          </Link>
        </div>
      </FormCard>
    );
  }

  if (status === "email-change") {
    return (
      <FormCard title="Changing your email address">
        <div className="grid gap-5">
          {error ? (
            <FormMessage kind="error">
              This link has expired or was already used. You can start again
              from Change Email in your account settings.
            </FormMessage>
          ) : (
            <>
              <p>
                <strong>
                  If you opened the link sent to your old address:
                </strong>{" "}
                we have now sent a second link to your new address. Open that
                one to finish.
              </p>
              <p>
                <strong>
                  If you opened the link sent to your new address:
                </strong>{" "}
                the change is complete. Use the new address to sign in from now
                on.
              </p>
            </>
          )}
          <Link href="/member/change-email" className={buttonVariants()}>
            Go to Change Email
          </Link>
        </div>
      </FormCard>
    );
  }

  return (
    <FormCard
      title="Verify your email"
      intro="Open the link we emailed you. If you cannot find it, ask for a new one here."
    >
      <div className="grid gap-5">
        {error ? (
          <FormMessage kind="error">
            This link has expired or is not valid. Please ask for a new one.
          </FormMessage>
        ) : null}
        <EmailRequestForm request="verify-email" />
      </div>
    </FormCard>
  );
}
