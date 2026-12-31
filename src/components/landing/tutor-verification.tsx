import {
  ArrowRight,
  BadgeCheck,
  GraduationCap,
  IdCard,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { PlaceholderLink } from "@/components/placeholder-link";
import { homeVerificationCopy } from "@/lib/landing/copy";

const verificationIcons = [
  IdCard,
  GraduationCap,
  ShieldCheck,
  UserCheck,
] as const;

export function TutorVerificationSection() {
  return (
    <section className="border-b bg-white py-14 sm:py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold tracking-[0.2em] text-brand-teal uppercase">
            {homeVerificationCopy.eyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-balance text-foreground sm:text-4xl">
            Every tutor is{" "}
            <span className="text-brand-teal">carefully checked</span> before
            joining
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
            {homeVerificationCopy.description}
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_1.35fr]">
          {homeVerificationCopy.steps.map((step, index) => {
            const Icon = verificationIcons[index];

            return (
              <div key={step.title} className="relative">
                <div className="h-full rounded-xl border bg-white px-5 pt-9 pb-6 text-center shadow-[0_12px_30px_rgba(11,42,58,0.05)]">
                  <span className="absolute top-0 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand-teal text-sm font-semibold text-white shadow-sm">
                    {index + 1}
                  </span>
                  <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-brand-teal/10 text-brand-teal">
                    <Icon className="size-9" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {step.description}
                  </p>
                </div>

                {index < homeVerificationCopy.steps.length - 1 ? (
                  <ArrowRight
                    className="absolute top-1/2 -right-5 z-10 hidden size-5 -translate-y-1/2 text-[#9AAFC1] lg:block"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            );
          })}

          <div className="rounded-xl border bg-brand-teal-soft p-6 shadow-[0_12px_30px_rgba(11,42,58,0.05)]">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-teal text-white">
              <BadgeCheck className="size-7" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-lg font-semibold text-foreground">
              {homeVerificationCopy.commitment.title}
            </h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {homeVerificationCopy.commitment.description}
            </p>
            <PlaceholderLink className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-teal underline-offset-4 transition-colors hover:underline">
              {homeVerificationCopy.commitment.cta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </PlaceholderLink>
          </div>
        </div>
      </div>
    </section>
  );
}
