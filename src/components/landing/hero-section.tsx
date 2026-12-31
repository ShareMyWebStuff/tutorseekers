import {
  BadgeCheck,
  CalendarClock,
  ListChecks,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { homeHeroCopy } from "@/lib/landing/copy";
import type { SubjectCatalogue } from "@/lib/subjects";
import { HeroSearchForm } from "./hero-search-form";

const trustIcons = [
  BadgeCheck,
  CalendarClock,
  ShieldCheck,
  ListChecks,
] as const;

export function HeroSection({ catalogue }: { catalogue: SubjectCatalogue }) {
  return (
    <section className="relative isolate overflow-hidden bg-primary">
      <div className="mx-auto w-full max-w-[1280px] px-4 pt-10 pb-14 sm:px-6 sm:pt-12 sm:pb-16 lg:px-8 lg:pt-14 lg:pb-20">
        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance text-white sm:text-5xl lg:text-[4.35rem] lg:leading-[1.02]">
          Find the right tutor faster — with{" "}
          <span className="text-brand-teal">real availability</span>
        </h1>

        <Card className="mt-8 rounded-[32px] shadow-[0_28px_80px_-34px_rgba(11,42,58,0.45)]">
          <CardContent className="p-6 sm:p-7 lg:p-8">
            <div className="max-w-2xl">
              <h2 className="text-xl font-semibold sm:text-2xl">
                Start your tutor search
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                Search by subject, level and location to compare tutors more
                clearly.
              </p>
            </div>
            <div className="mt-6">
              <HeroSearchForm catalogue={catalogue} />
              <p className="mt-4 text-xs leading-6 text-muted-foreground sm:text-sm">
                {homeHeroCopy.ctaNote}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {homeHeroCopy.trustPoints.map((point, index) => {
            const Icon = trustIcons[index];
            return (
              <div
                key={point}
                className="flex items-center gap-3 rounded-2xl border bg-[#10394A]/85 px-4 py-3"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/6 text-brand-teal">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <p className="text-sm leading-6 font-medium text-[#F7F4EF]">
                  {point}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 max-w-5xl">
          <p className="text-lg leading-8 text-white/92 sm:text-xl">
            {homeHeroCopy.description}
          </p>
          <p className="mt-3 max-w-4xl text-sm leading-6 text-[#F7F4EF]/78 sm:text-base">
            {homeHeroCopy.helper}
          </p>
        </div>
      </div>
    </section>
  );
}
