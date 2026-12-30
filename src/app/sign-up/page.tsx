import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormCard, linkStyle } from "@/components/form/form-card";
import { SignUpForm } from "@/components/sign-up/sign-up-form";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage({
  searchParams,
}: PageProps<"/sign-up">) {
  if (await currentUser()) redirect("/dashboard");
  const { type } = await searchParams;
  return (
    <FormCard
      title="Sign up"
      intro={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className={linkStyle}>
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm
        // Starts afresh if someone follows a link for the other type.
        key={String(type)}
        accountType={type === "parent" || type === "tutor" ? type : undefined}
      />
    </FormCard>
  );
}
