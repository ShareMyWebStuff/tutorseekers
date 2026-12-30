import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { FormCard } from "@/components/form/form-card";
import { FormMessage } from "@/components/form/form-message";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Reset password",
  // The address holds a one-time token, so never pass it to another site.
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) {
    return (
      <FormCard title="Reset your password">
        <div className="grid gap-5">
          <FormMessage kind="error">
            This link has expired or was already used.
          </FormMessage>
          <Link href="/forgot-password" className={buttonVariants()}>
            Get a new link
          </Link>
        </div>
      </FormCard>
    );
  }
  return (
    <FormCard title="Choose a new password">
      <ResetPasswordForm token={token} />
    </FormCard>
  );
}
