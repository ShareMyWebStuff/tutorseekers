import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  Languages,
  Lightbulb,
  Rocket,
  Star,
  UserRound,
  Video,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { MaybeLink } from "@/components/maybe-link";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import type { OwnQualification } from "@/lib/profile/qualifications";
import type { OwnProfile } from "@/lib/profile/read";
import type { KnownLanguage, TaughtSubject } from "@/lib/profile/teaching";
import type { TutorLinks, TutorProgress } from "@/lib/profile/tutor";
import { cn } from "@/lib/utils";
import { AboutCard } from "./about-card";
import { CardHeading, EmptyState, SectionCard } from "./cards";
import { HeaderCard, type MediaSummary } from "./header-card";
import { QualificationsCard } from "./qualifications-card";
import { LanguagesTable } from "./languages-table";
import { arrowLink, Progress } from "./progress";
import { TaughtSubjects } from "./taught-subjects";

export function TutorProfile({
  profile,
  media,
  progress,
  subjects,
  languages,
  qualifications,
  dbs,
  week,
  links,
  publicHref,
}: {
  profile: OwnProfile;
  media: MediaSummary;
  progress: TutorProgress;
  subjects: TaughtSubject[];
  languages: KnownLanguage[];
  qualifications: OwnQualification[];
  dbs: { hasAny: boolean; isVerified: boolean };
  /** One week of it. */
  week: ReactNode;
  links: TutorLinks;
  /** What other people see. */
  publicHref: string;
}) {
  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="min-w-0 space-y-5">
        <HeaderCard
          profile={profile}
          media={media}
          dbs={dbs}
          editHref={links.overview}
        />
        <QuickWins progress={progress} links={links} />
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
            <LanguagesTable languages={languages} />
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
        <Progress progress={progress} links={links} publicHref={publicHref} />
        <section className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-6 shadow-sm">
          <CardHeading icon={Lightbulb}>Why this matters</CardHeading>
          <p className="mt-2 text-sm leading-6 text-brand-slate">
            A complete profile builds trust and helps students and parents
            choose you.
          </p>
          <Link href={links.tips} className={arrowLink}>
            See tips for more views
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
        <section className="rounded-xl border border-[#d9d3f7] bg-[#f1eeff] p-6 shadow-sm">
          <CardHeading icon={Video}>Want more bookings?</CardHeading>
          <p className="mt-2 text-sm leading-6 text-brand-slate">
            Responding quickly and keeping your availability up to date can
            significantly increase your chances of getting booked.
          </p>
          <Link href={links.tips} className={arrowLink}>
            See our top tips
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      </aside>
    </div>
  );
}

function QuickWins({
  progress: { hasAbout, hasAvailability, photo },
  links,
}: {
  progress: TutorProgress;
  links: TutorLinks;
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
