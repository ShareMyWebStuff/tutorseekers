import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/sign-up/sign-up-form";
import { SignUpIntro } from "@/components/sign-up/sign-up-intro";
import { isGoogleNotice } from "@/lib/google/notices";
import { findVisit, VISIT_COOKIE } from "@/lib/google/visit";
import { isAccountType } from "@/lib/sign-up/schema";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage({
  searchParams,
}: PageProps<"/sign-up">) {
  if (await currentUser()) redirect("/member");
  const { type, google } = await searchParams;
  // Only someone just back from Google has anything to pick up again.
  const visit = google
    ? await findVisit((await cookies()).get(VISIT_COOKIE)?.value)
    : null;
  const identity = visit?.identity;
  const notice =
    google === "register" && !identity
      ? "expired"
      : isGoogleNotice(google)
        ? google
        : undefined;
  return (
    <SignUpForm
      // Starts afresh if someone follows a link for the other type.
      key={String(type)}
      accountType={isAccountType(type) ? type : undefined}
      google={
        identity && {
          email: identity.email,
          firstName: identity.firstName,
          lastName: identity.lastName,
        }
      }
      saved={visit?.details}
      notice={notice}
      intro={<SignUpIntro />}
    />
  );
}
