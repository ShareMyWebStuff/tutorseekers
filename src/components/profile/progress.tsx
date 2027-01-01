import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Gauge,
  MinusCircle,
} from "lucide-react";
import Link from "next/link";
import { MaybeLink } from "@/components/maybe-link";
import { buttonVariants } from "@/components/ui/button";
import type { TutorLinks, TutorProgress } from "@/lib/profile/tutor";
import { cn } from "@/lib/utils";
import { CardHeading, panelStyle } from "./cards";

export const arrowLink =
  "mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-teal-dark hover:underline";

type Check = {
  label: string;
  /** What to do next, until it is complete. */
  action: string;
  isComplete?: boolean;
  isOptional?: boolean;
  href?: string;
};

/** How complete a tutor's profile is, and what to do next. */
export function Progress({
  progress,
  links,
  publicHref,
  hasTipsLink = true,
}: {
  progress: TutorProgress;
  links: TutorLinks;
  publicHref: string;
  /** Not on the tips page itself. */
  hasTipsLink?: boolean;
}) {
  const { photo, video } = progress;
  const checks: Check[] = [
    {
      label: "Profile photo",
      action: photo === "waiting" ? "Being checked" : "Add photo",
      isComplete: photo === "approved",
      href: links.photos,
    },
    {
      label: "About you",
      action: "Add details",
      isComplete: progress.hasAbout,
      href: links.about,
    },
    {
      label: "Subjects taught",
      action: "Add subjects",
      isComplete: progress.hasSubjects,
      href: links.subjects,
    },
    {
      label: "Tutoring availability",
      action: "Add availability",
      isComplete: progress.hasAvailability,
      href: links.availability,
    },
    {
      label: "Qualifications",
      action: "Add details",
      isComplete: progress.hasQualifications,
      href: `${links.qualifications}/add`,
    },
    {
      label: "Languages",
      action: "Optional",
      isComplete: progress.hasLanguages,
      isOptional: true,
      href: links.languages,
    },
    {
      label: "Video introduction",
      action: video === "waiting" ? "Being checked" : "Optional",
      isComplete: video === "approved",
      isOptional: true,
      href: links.videos,
    },
  ];
  const required = checks.filter(({ isOptional }) => !isOptional);
  const percent = Math.round(
    (required.filter(({ isComplete }) => isComplete).length / required.length) *
      100,
  );
  return (
    <>
      <section className={panelStyle}>
        <CardHeading icon={Gauge}>Profile strength</CardHeading>
        <div className="mt-5 flex items-center gap-5">
          <div
            className="flex size-24 shrink-0 items-center justify-center rounded-full"
            style={{
              background: `conic-gradient(var(--brand-teal) ${percent}%, var(--muted) 0)`,
            }}
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-card text-xl font-semibold">
              {percent}%
            </span>
          </div>
          <div>
            <p className="font-semibold">
              {percent >= 70 ? "Good progress!" : "Good start!"}
            </p>
            <p className="mt-1 text-sm leading-5 text-brand-slate">
              Complete the remaining steps to increase your visibility and get
              more enquiries.
            </p>
          </div>
        </div>
        {hasTipsLink ? (
          <Link href={links.tips} className={arrowLink}>
            See tips for each section
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </section>

      <section className={panelStyle}>
        <CardHeading icon={ClipboardCheck}>Profile checklist</CardHeading>
        <ul className="mt-5 divide-y border-t">
          {checks.map(({ label, action, isComplete, isOptional, href }) => {
            const Icon = isComplete
              ? CheckCircle2
              : isOptional
                ? MinusCircle
                : AlertCircle;
            return (
              <li key={label}>
                <MaybeLink
                  href={href}
                  className="flex items-center gap-3 py-4 text-sm font-semibold hover:underline"
                >
                  <Icon
                    className={cn(
                      "size-5 shrink-0",
                      isComplete
                        ? "text-brand-teal"
                        : isOptional
                          ? "text-[#9aaabb]"
                          : "text-[#f59e0b]",
                    )}
                    aria-hidden="true"
                  />
                  <span className="flex-1">{label}</span>
                  <span
                    className={cn(
                      "text-xs",
                      isComplete
                        ? "text-brand-teal-dark"
                        : isOptional
                          ? "text-brand-slate"
                          : "text-brand-orange",
                    )}
                  >
                    {isComplete ? "Complete" : action}
                  </span>
                </MaybeLink>
              </li>
            );
          })}
        </ul>
        <Link
          href={publicHref}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-5 w-full text-brand-teal-dark",
          )}
        >
          <Eye aria-hidden="true" />
          View my profile
        </Link>
      </section>
    </>
  );
}
