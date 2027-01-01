import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/sign-up/sign-up-form";
import { SignUpIntro } from "@/components/sign-up/sign-up-intro";
import { isAccountType } from "@/lib/sign-up/schema";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage({
  searchParams,
}: PageProps<"/sign-up">) {
  if (await currentUser()) redirect("/dashboard");
  const { type } = await searchParams;
  return (
    <SignUpForm
      // Starts afresh if someone follows a link for the other type.
      key={String(type)}
      accountType={isAccountType(type) ? type : undefined}
      intro={<SignUpIntro />}
    />
  );
}
