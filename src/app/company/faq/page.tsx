import type { Metadata } from "next";
import { FaqList } from "@/components/company/faq-list";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description:
    "Answers to common questions about booking, paying for, changing and cancelling lessons on TutorSeekers.",
};

export default function FaqPage() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <p className="text-sm font-semibold tracking-[0.18em] text-brand-teal uppercase">
          Help and support
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">
          Frequently asked questions
        </h1>
        <div className="mt-6">
          <FaqList />
        </div>
      </div>
    </div>
  );
}
