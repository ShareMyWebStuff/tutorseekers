import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Gauge,
  Languages,
  Lightbulb,
  MinusCircle,
  Rocket,
  Star,
  UserRound,
  Video,
} from "lucide-react";
import type { ReactNode } from "react";
import { MaybeLink } from "@/components/maybe-link";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import type { OwnQualification } from "@/lib/profile/qualifications";
import type { OwnProfile } from "@/lib/profile/read";
import type { KnownLanguage, TaughtSubject } from "@/lib/profile/teaching";
import { cn } from "@/lib/utils";
import { AboutCard } from "./about-card";
import { CardHeading, EmptyState, panelStyle, SectionCard } from "./cards";
import { HeaderCard, type MediaSummary } from "./header-card";
import { QualificationsCard } from "./qualifications-card";
import { ProfileTable } from "./profile-table";
import { TaughtSubjects } from "./taught-subjects";

const arrowLink =
  "mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-teal-dark hover:underline";

/** The pages that edit each part. */
type Links = Record<
  | "about"
  | "overview"
  | "subjects"
  | "languages"
  | "photos"
  | "videos"
  | "qualifications"
  | "availability",
  string
>;

/** They only count once an admin has approved one. */
export type MediaProgress = "none" | "waiting" | "approved";

export function TutorProfile({
  profile,
  media,
  photo,
  video,
  subjects,
  languages,
  qualifications,
  hasAvailability,
  week,
  links,
}: {
  profile: OwnProfile;
  media: MediaSummary;
  photo: MediaProgress;
  video: MediaProgress;
  subjects: TaughtSubject[];
  languages: KnownLanguage[];
  qualifications: OwnQualification[];
  /** From today on. */
  hasAvailability: boolean;
  /** One week of it. */
  week: ReactNode;
  links: Links;
}) {
  const progress = {
    links,
    photo,
    video,
    hasAbout: Boolean(profile.about.text.aboutYou),
    hasSubjects: subjects.length > 0,
    hasLanguages: languages.length > 0,
    hasAvailability,
    hasQualifications: qualifications.length > 0,
  };
  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="min-w-0 space-y-5">
        <HeaderCard
          profile={profile}
          media={media}
          isTutor
          editHref={links.overview}
        />
        <QuickWins {...progress} />
        <AboutCard about={profile.about} isTutor href={links.about} />
        <SectionCard
          title="Subjects Taught"
          icon={BookOpen}
          action={{ label: "Edit", href: links.subjects }}
        >
          {subjects.length > 0 ? (
            <TaughtSubjects subjects={subjects} />
          ) : (
            <EmptyState>No subjects entered.</EmptyState>
          )}
        </SectionCard>
        <SectionCard
          title="Tutoring Availability"
          icon={CalendarDays}
          action={{ label: "Manage", href: links.availability }}
        >
          {week}
        </SectionCard>
        <QualificationsCard
          qualifications={qualifications}
          qualificationsHref={links.qualifications}
        />
        <SectionCard
          title="Languages"
          icon={Languages}
          action={{ label: "Edit", href: links.languages }}
        >
          {languages.length > 0 ? (
            <ProfileTable
              columns={[
                "Language",
                "Written Proficiency",
                "Spoken Proficiency",
                "Native",
              ]}
              rows={languages.map((language) => ({
                key: language.id,
                cells: [
                  language.name,
                  language.writtenLevel,
                  language.spokenLevel,
                  language.isNative ? "Yes" : "No",
                ],
              }))}
            />
          ) : (
            <EmptyState>No languages entered.</EmptyState>
          )}
        </SectionCard>
        <Reviews />
      </div>
      <aside
        aria-label="Improve your profile"
        className="min-w-0 space-y-5 text-brand-ink"
      >
        <Progress {...progress} />
        <section className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-6 shadow-sm">
          <CardHeading icon={Lightbulb}>Why this matters</CardHeading>
          <p className="mt-2 text-sm leading-6 text-brand-slate">
            A complete profile builds trust and helps students and parents
            choose you.
          </p>
          <PlaceholderLink className={arrowLink}>
            See tips for more views
            <ArrowRight className="size-4" aria-hidden="true" />
          </PlaceholderLink>
        </section>
        <section className="rounded-xl border border-[#d9d3f7] bg-[#f1eeff] p-6 shadow-sm">
          <CardHeading icon={Video}>Want more bookings?</CardHeading>
          <p className="mt-2 text-sm leading-6 text-brand-slate">
            Responding quickly and keeping your availability up to date can
            significantly increase your chances of getting booked.
          </p>
          <PlaceholderLink className={arrowLink}>
            See our top tips
            <ArrowRight className="size-4" aria-hidden="true" />
          </PlaceholderLink>
        </section>
      </aside>
    </div>
  );
}

function QuickWins({
  hasAbout,
  hasAvailability,
  photo,
  links,
}: {
  hasAbout: boolean;
  hasAvailability: boolean;
  photo: MediaProgress;
  links: Links;
}) {
  const wins = [
    {
      icon: Camera,
      title: "Add a profile photo",
      text: "Profiles with photos get more views.",
      action: photo === "none" ? "Add photo" : "Manage photos",
      href: links.photos,
    },
    {
      icon: UserRound,
      title: "Write about yourself",
      text: "A strong bio helps students understand how you teach.",
      action: hasAbout ? "Edit about you" : "Add about you",
      href: links.about,
    },
    {
      icon: CalendarDays,
      title: "Set your availability",
      text: "Students can't book you until you add availability.",
      action: hasAvailability ? "Manage availability" : "Set availability",
      href: links.availability,
    },
  ];
  return (
    <section className="min-w-0 rounded-xl border border-brand-teal-line bg-brand-teal-soft p-5 text-brand-ink shadow-sm">
      <CardHeading icon={Rocket}>Quick wins</CardHeading>
      <p className="mt-1 text-sm text-brand-slate">
        Complete these key steps to start getting more enquiries.
      </p>
      <ul className="mt-5 grid gap-4 md:grid-cols-3">
        {wins.map(({ icon: Icon, title, text, action, href }) => (
          <li key={title} className="rounded-lg bg-white/55 p-4">
            <Icon className="size-8 text-brand-teal-dark" aria-hidden="true" />
            <h3 className="mt-4 text-sm font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-5 text-brand-slate">{text}</p>
            <MaybeLink href={href} className={arrowLink}>
              {action}
              <ArrowRight className="size-4" aria-hidden="true" />
            </MaybeLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Check = {
  label: string;
  /** What to do next, until it is complete. */
  action: string;
  isComplete?: boolean;
  isOptional?: boolean;
  href?: string;
};

function Progress({
  photo,
  video,
  hasAbout,
  hasSubjects,
  hasLanguages,
  hasAvailability,
  hasQualifications,
  links,
}: {
  photo: MediaProgress;
  video: MediaProgress;
  hasAbout: boolean;
  hasSubjects: boolean;
  hasLanguages: boolean;
  hasAvailability: boolean;
  hasQualifications: boolean;
  links: Links;
}) {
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
      isComplete: hasAbout,
      href: links.about,
    },
    {
      label: "Subjects taught",
      action: "Add subjects",
      isComplete: hasSubjects,
      href: links.subjects,
    },
    {
      label: "Tutoring availability",
      action: "Add availability",
      isComplete: hasAvailability,
      href: links.availability,
    },
    {
      label: "Qualifications",
      action: "Add details",
      isComplete: hasQualifications,
      href: `${links.qualifications}/add`,
    },
    {
      label: "Languages",
      action: "Optional",
      isComplete: hasLanguages,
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
        <PlaceholderLink className={arrowLink}>
          See tips for each section
          <ArrowRight className="size-4" aria-hidden="true" />
        </PlaceholderLink>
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
        <PlaceholderLink
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-5 w-full text-brand-teal-dark",
          )}
        >
          <Eye aria-hidden="true" />
          View my profile
        </PlaceholderLink>
      </section>
    </>
  );
}

/** Always empty until lessons can be booked and reviewed. */
function Reviews() {
  return (
    <SectionCard title="Reviews" icon={Star}>
      <div className="rounded-lg border border-dashed bg-[#f8fbfe] p-4 text-sm">
        <p className="text-brand-slate">You don&apos;t have any reviews yet.</p>
        <div className="mt-4 flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">
              Ask your first student for a review
            </h3>
            <p className="mt-1 text-brand-slate">
              After a lesson, ask your student to leave a review to help others
              choose you.
            </p>
          </div>
          <PlaceholderLink
            className={cn(
              buttonVariants({ variant: "outline" }),
              "text-brand-teal-dark",
            )}
          >
            Learn how
          </PlaceholderLink>
        </div>
      </div>
    </SectionCard>
  );
}
