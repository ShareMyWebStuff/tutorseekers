import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { FormCard } from "@/components/form/form-card";
import { currentUser, safeReturnPath } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const returnTo = safeReturnPath((await searchParams).next);
  if (await currentUser()) redirect(returnTo);
  return (
    <FormCard title="Sign in">
      <SignInForm returnTo={returnTo} />
    </FormCard>
  );
}
