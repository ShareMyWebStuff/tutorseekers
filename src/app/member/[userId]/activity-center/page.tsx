import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActivityCard } from "@/components/activity-center/activity-card";
import { activityCards } from "@/components/activity-center/cards";
import { ValidateChanges } from "@/components/activity-center/validate-changes";
import { VerificationAlert } from "@/components/activity-center/verification-alert";
import { Badge } from "@/components/ui/badge";
import {
  activityCenterPath,
  requireUser,
  verificationPath,
} from "@/lib/session";
import { getSignInMethods } from "@/lib/sign-in-methods";
import { accountTypes } from "@/lib/sign-up/schema";

export const metadata: Metadata = { title: "Activity Center" };

const roleNames = { admin: "Admin", ...accountTypes };

export default async function ActivityCenterPage({
  params,
}: PageProps<"/member/[userId]/activity-center">) {
  const user = await requireUser("/member");
  // People only ever see their own.
  if ((await params).userId !== user.id) redirect(activityCenterPath(user.id));
  const cards = activityCards(user, await getSignInMethods(user.id));

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 md:space-y-8 md:px-6 md:py-10">
      <header>
        <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">
          Activity Center
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage your account activity, profile details, and member tools.
        </p>
        <div className="mt-3">
          <Badge className="border-transparent bg-muted text-muted-foreground hover:bg-muted">
            Account type: {roleNames[user.role]}
          </Badge>
        </div>
      </header>

      {user.role === "admin" ? <ValidateChanges /> : null}
      {user.role === "tutor" ? (
        <VerificationAlert href={verificationPath(user.id)} />
      ) : null}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <ActivityCard key={card.title} {...card} />
        ))}
      </div>
    </div>
  );
}
