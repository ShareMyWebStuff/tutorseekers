import type { Metadata } from "next";
import { EmailRequestForm } from "@/components/auth/email-request-form";
import { FormCard } from "@/components/form/form-card";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <FormCard
      title="Forgot your password?"
      intro="Enter your email address and we will send you a link to choose a new one."
    >
      <EmailRequestForm request="reset-password" />
    </FormCard>
  );
}
