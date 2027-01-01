import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import {
  familyTips,
  guideFaqs,
  successTips,
} from "@/components/guidance/family-guide";
import { SmallTip, SupportBand, TipCard } from "@/components/guidance/tips";
import { BackLink } from "@/components/profile/back-link";
import { panelStyle } from "@/components/profile/cards";
import { profilePath, requireProfileOwner } from "@/lib/session";

export const metadata: Metadata = { title: "How to find the right tutor" };

export default async function GuidePage({
  params,
}: PageProps<"/member/[userId]/profile/guide">) {
  const { id } = await requireProfileOwner((await params).userId, "guide");
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <BackLink label="Back to Profile" href={profilePath(id)} />
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold md:text-4xl">
          Guide: How to find the right tutor
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-brand-slate">
          Finding the right tutor can make all the difference. Follow these tips
          to help you choose the best match for your goals.
        </p>
      </header>

      <section className={panelStyle}>
        <h2 className="text-lg font-semibold">
          10 tips for finding the right tutor
        </h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {familyTips.map((tip, index) => (
            <TipCard key={tip.title} tip={tip} number={index + 1} />
          ))}
        </ol>
      </section>

      <section className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-6">
        <h2 className="text-lg font-semibold">More ways to succeed</h2>
        <ul className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {successTips.map((tip) => (
            <SmallTip key={tip.title} {...tip} />
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Frequently asked questions</h2>
        <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
          {guideFaqs.map(({ question, answer }, index) => (
            <details key={question} open={index === 0} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold -outline-offset-2">
                {question}
                <ChevronDown
                  className="size-4 shrink-0 transition group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-4 text-sm leading-6 text-brand-slate">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <SupportBand
        title="Still need help?"
        text="Our support team is here to help you find the perfect tutor."
      />
    </div>
  );
}
