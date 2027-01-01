import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { SignInIntro } from "@/components/auth/sign-in-intro";
import { isGoogleNotice } from "@/lib/google/notices";
import { currentUser, safeReturnPath } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const { next, google } = await searchParams;
  const returnTo = safeReturnPath(next);
  if (await currentUser()) redirect(returnTo);
  return (
    <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.72fr)] lg:items-center lg:px-8">
      <SignInIntro />
      <SignInForm
        returnTo={returnTo}
        notice={isGoogleNotice(google) ? google : undefined}
      />
    </div>
  );
}
