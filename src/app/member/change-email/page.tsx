import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { ListPage } from "@/components/people/list-page";
import { panelStyle } from "@/components/profile/cards";
import { Badge } from "@/components/ui/badge";
import { activityCenterPath, requireUser } from "@/lib/session";
import { getSignInMethods } from "@/lib/sign-in-methods";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Change Email" };

export default async function ChangeEmailPage() {
  const { id, email } = await requireUser("/member/change-email");
  const { createdWithGoogle } = await getSignInMethods(id);
  if (createdWithGoogle) redirect(activityCenterPath(id));
  return (
    <ListPage
      userId={id}
      title="Change Email"
      intro="Update the email address used on your TutorSeekers account and verify the new address securely."
    >
      <section className={cn(panelStyle, "max-w-3xl space-y-6 md:p-7")}>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">Account email</h2>
          <p className="text-sm leading-6 text-brand-slate">
            We will ask you to confirm the change from your current address
            before we check the new one.
          </p>
        </div>
        <div className="rounded-xl border bg-[#f8fafc] p-4">
          <p className="text-sm font-medium">Current email</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="min-w-0 font-semibold wrap-anywhere">{email}</p>
            {/* Nobody can sign in until their address is verified. */}
            <Badge className="border-brand-teal-line bg-brand-teal-soft text-brand-teal-dark hover:bg-brand-teal-soft">
              Verified
            </Badge>
          </div>
        </div>
        <ChangeEmailForm currentEmail={email} />
      </section>
    </ListPage>
  );
}
