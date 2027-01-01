import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { compactPrimaryCtaClass } from "@/lib/landing/cta-styles";
import { tutorSignUpHref } from "@/lib/landing/tutor-copy";
import { cn } from "@/lib/utils";

const freeStudentBenefits = [
  "Keep 100% of your lesson fees",
  "No platform fees or monthly charges",
  "Only standard Stripe fees when you receive payments",
  "The same great tools to run your business",
] as const;

export function TutorFreePlatformSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.95fr)] lg:items-center lg:px-8">
        <div className="relative min-h-[280px]" aria-hidden="true">
          <div className="absolute top-6 left-0 hidden h-32 w-20 rounded-full bg-[#7CB342]/15 blur-2xl sm:block" />
          <div className="relative mx-auto max-w-xl">
            <div className="rounded-2xl border-4 border-[#102A43] bg-white p-4 shadow-[0_24px_70px_rgba(11,42,58,0.18)]">
              <div className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 sm:grid-cols-[130px_minmax(0,1fr)]">
                <div className="rounded-xl bg-background p-3">
                  {[
                    "Overview",
                    "Lessons",
                    "Students",
                    "Messages",
                    "Resources",
                    "Earnings",
                  ].map((item) => (
                    <div
                      key={item}
                      className="mb-3 h-3 rounded-full bg-border"
                    />
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="h-3 w-32 rounded-full bg-border" />
                    <span className="h-7 w-14 rounded-lg bg-brand-teal" />
                  </div>
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 rounded-xl border p-3"
                    >
                      <span className="size-9 shrink-0 rounded-full bg-[#F2C94C]/30" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <span className="block h-3 w-28 max-w-full rounded-full bg-[#C8D6E2]" />
                        <span className="block h-2 w-44 max-w-full rounded-full bg-[#E4EAF0]" />
                      </div>
                      <span className="h-7 w-12 shrink-0 rounded-lg bg-brand-teal" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="absolute right-6 -bottom-8 w-32 rounded-[1.6rem] border-4 border-[#102A43] bg-white p-3 shadow-[0_20px_50px_rgba(11,42,58,0.22)]">
              <div className="space-y-4">
                {["Earnings", "Payout", "Fees"].map((label, index) => (
                  <div
                    key={label}
                    className="flex items-center justify-between text-[10px] text-muted-foreground"
                  >
                    <span>{label}</span>
                    <span
                      className={
                        index === 2
                          ? "font-semibold text-brand-teal"
                          : "text-foreground"
                      }
                    >
                      {index === 0
                        ? "£1,240.00"
                        : index === 1
                          ? "£1,240.00"
                          : "£0.00"}
                    </span>
                  </div>
                ))}
                <div className="h-1.5 rounded-full bg-brand-teal" />
              </div>
            </div>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold tracking-[0.2em] text-brand-teal uppercase">
            Use for free with your own students
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-balance text-foreground sm:text-4xl">
            Already have students? Use{" "}
            <span className="text-brand-teal">
              TutorSeekers completely free.
            </span>
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            Manage your lessons, notes, resources and payments all in one place.
            No subscription, no hidden fees.
          </p>

          <ul className="mt-6 space-y-3">
            {freeStudentBenefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-3 text-sm leading-6 text-foreground"
              >
                <CheckCircle2
                  className="mt-0.5 size-5 shrink-0 text-brand-teal"
                  aria-hidden="true"
                />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center">
            <Link
              href={tutorSignUpHref}
              className={cn(buttonVariants(), compactPrimaryCtaClass)}
            >
              Get started for free
              <ArrowRight className="size-4" />
            </Link>
            <div className="flex size-24 items-center justify-center rounded-full bg-brand-teal text-center text-white shadow-[0_18px_42px_rgba(31,167,160,0.32)]">
              <div>
                <p className="text-3xl leading-none font-semibold">£0</p>
                <p className="mt-1 text-[11px] leading-4 font-semibold">
                  Platform fees always
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
