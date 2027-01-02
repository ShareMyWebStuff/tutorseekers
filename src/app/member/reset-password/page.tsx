import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { ResetLinkForm } from "@/components/account/reset-link-form";
import { ListPage } from "@/components/people/list-page";
import { panelStyle, RoundIcon } from "@/components/profile/cards";
import { requireUser } from "@/lib/session";
import { getSignInMethods } from "@/lib/sign-in-methods";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reset Password" };

export default async function MemberResetPasswordPage() {
  const { id, email } = await requireUser("/member/reset-password");
  const { hasPassword } = await getSignInMethods(id);
  return (
    <ListPage
      userId={id}
      title="Reset your password"
      intro="We'll send a secure link to your current TutorSeekers sign-in address so you can reset your password."
    >
      <section className={cn(panelStyle, "max-w-3xl space-y-6 md:p-7")}>
        {hasPassword ? (
          <>
            <div className="flex items-center gap-4 border-b pb-6">
              <RoundIcon icon={Mail} />
              <div className="space-y-1">
                <h2 className="text-xl font-semibold">Email me a reset link</h2>
                <p className="text-sm leading-6 text-brand-slate">
                  Changing your password signs you out everywhere, so you will
                  need to sign in again with the new one.
                </p>
              </div>
            </div>
            <ResetLinkForm email={email} />
          </>
        ) : (
          <div className="space-y-1">
            <h2 className="text-xl font-semibold">
              Password sign-in not enabled
            </h2>
            <p className="text-sm leading-6 text-brand-slate">
              You sign in with Google, so there is no password to reset.
            </p>
          </div>
        )}
      </section>
    </ListPage>
  );
}
