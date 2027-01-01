import {
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  Clock3,
  CreditCard,
  MessageSquareMore,
  Video,
} from "lucide-react";
import Link from "next/link";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { compactPrimaryCtaClass } from "@/lib/landing/cta-styles";
import { tutorHeroFeatures, tutorSignUpHref } from "@/lib/landing/tutor-copy";
import { cn } from "@/lib/utils";

const featureIcons = {
  availability: Clock3,
  payments: CreditCard,
  workflow: MessageSquareMore,
  resources: BookOpenText,
  online: Video,
};

export function TutorHeroSection() {
  return (
    <section className="overflow-hidden bg-primary">
      <div className="mx-auto w-full max-w-[1280px] px-4 pt-10 pb-16 sm:px-6 sm:pt-12 sm:pb-16 lg:px-8 lg:pt-14 lg:pb-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.72fr)] lg:items-center">
          <div className="max-w-3xl">
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance text-primary-foreground sm:text-5xl lg:text-[4.35rem] lg:leading-[1.02]">
              Keep <span className="text-brand-teal">100%</span> of your lesson
              fees and earn beyond the lesson.
            </h1>
            <p className="mt-6 text-lg leading-8 font-semibold text-primary-foreground">
              No commission. No subscription.
            </p>
            <p className="mt-2 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
              Use TutorSeekers for free with your own students, or get
              discovered by new ones.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={tutorSignUpHref}
                className={cn(
                  buttonVariants(),
                  "min-w-44",
                  compactPrimaryCtaClass,
                )}
              >
                Become a tutor
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <PlaceholderLink
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "min-w-44 border-white/80 bg-transparent text-white hover:bg-white/10",
                )}
              >
                Talk to us
              </PlaceholderLink>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                {
                  title: "No commission",
                  description: "Keep 100% of your fees.",
                },
                {
                  title: "Use for free",
                  description: "With your own students.",
                },
                {
                  title: "Only pay Stripe fees",
                  description: "When you get paid.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl border border-white/75 bg-[#10394A]/85 px-4 py-3"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/6 text-brand-teal">
                    <CheckCircle2 className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm leading-5 font-semibold text-primary-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-primary-foreground/72">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Card className="h-full border-white/15 bg-white/95 shadow-[0_24px_60px_-30px_rgba(8,24,35,0.55)]">
            <CardHeader className="space-y-3 pb-4">
              <CardTitle className="text-2xl leading-8 text-foreground">
                Everything you need to run your tutoring business
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <ul className="space-y-3">
                {tutorHeroFeatures.map((item) => {
                  const Icon = featureIcons[item.key];

                  return (
                    <li key={item.key} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="pt-1 text-sm leading-6 text-muted-foreground">
                        {item.text}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
