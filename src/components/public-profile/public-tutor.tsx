import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  GraduationCap,
  Languages,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import type { ComponentProps } from "react";
import { WeekGrid } from "@/components/availability/week-grid";
import { FavouriteButton } from "@/components/people/favourite-button";
import { PlaceholderLink } from "@/components/placeholder-link";
import { AboutWords } from "@/components/profile/about-card";
import {
  EmptyState,
  panelStyle,
  SectionCard,
} from "@/components/profile/cards";
import {
  Facts,
  studyFacts,
  tutoringFacts,
  yesNo,
} from "@/components/profile/facts";
import { PhotoFrame } from "@/components/profile/header-card";
import { LanguagesTable } from "@/components/profile/languages-table";
import { TaughtSubjects } from "@/components/profile/taught-subjects";
import { Button, buttonVariants } from "@/components/ui/button";
import { joinedLabel, lastOnlineLabel } from "@/lib/profile/labels";
import type { PublicProfile, PublicTeaching } from "@/lib/profile/public";
import { cn } from "@/lib/utils";
import { IntroVideo } from "./intro-video";

/** Only signed-in people can get in touch, and nobody can message themselves. */
type Contact = "ready" | "own" | "hidden";

/** A tutor, as other people see them. */
export function PublicTutor({
  profile,
  teaching: { subjects, languages, qualifications, week, isDbsVerified },
  weekLinks,
  contact,
  isFavourite,
}: {
  profile: PublicProfile;
  teaching: PublicTeaching;
  weekLinks: Pick<ComponentProps<typeof WeekGrid>, "previousHref" | "nextHref">;
  contact: Contact;
  /** Null for people who cannot save tutors. */
  isFavourite: boolean | null;
}) {
  const { preferredName, about } = profile;
  return (
    <>
      <header className="space-y-2">
        <p className="text-xs font-semibold tracking-widest text-brand-slate uppercase">
          Tutor profile
        </p>
        <h1 className="text-3xl font-semibold wrap-anywhere md:text-4xl">
          {preferredName}
        </h1>
        <p className="max-w-3xl text-sm text-brand-slate">
          Browse the tutor&apos;s profile, review their qualifications and
          languages, and explore their availability before getting in touch.
        </p>
      </header>
      <Header
        profile={profile}
        subjects={subjects.map(({ name }) => name)}
        isDbsVerified={isDbsVerified}
        contact={contact}
        isFavourite={isFavourite}
      />
      <SectionCard title={`About ${preferredName}`} icon={UserRound}>
        {about.aboutYou || about.experience || about.methods ? (
          <div className="space-y-4">
            <AboutWords text={about} isTutor />
          </div>
        ) : (
          <EmptyState>
            This tutor has not published an about section yet.
          </EmptyState>
        )}
      </SectionCard>
      <SectionCard
        title="Tutoring Availability"
        icon={CalendarDays}
        // Bookings are not built yet.
        action={contact === "ready" ? { label: "Request Booking" } : undefined}
      >
        <WeekGrid days={week} {...weekLinks} />
      </SectionCard>
      <SectionCard title="Subjects Taught" icon={BookOpen}>
        {subjects.length > 0 ? (
          <TaughtSubjects subjects={subjects} />
        ) : (
          <EmptyState>This tutor has not added any subjects yet.</EmptyState>
        )}
      </SectionCard>
      {qualifications.length > 0 ? (
        <SectionCard title="Qualifications" icon={GraduationCap}>
          <ul className="space-y-4">
            {qualifications.map(
              ({ id, name, institute, level, year, subjects }) => (
                <li key={id} className="rounded-2xl border bg-[#f8fafc] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold wrap-anywhere">
                        {name || institute}
                      </h3>
                      <p className="mt-1 text-sm wrap-anywhere text-brand-slate">
                        {name ? `${institute} - ` : null}
                        {level} - {year}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-teal-dark px-2.5 py-1 text-sm font-semibold text-white">
                      <ShieldCheck className="size-4" aria-hidden="true" />
                      Verified
                    </span>
                  </div>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {subjects.map(({ subject, grade }, index) => (
                      <li
                        key={index}
                        className="rounded-full border bg-card px-3 py-1 text-sm wrap-anywhere"
                      >
                        {subject}: {grade}
                      </li>
                    ))}
                  </ul>
                </li>
              ),
            )}
          </ul>
        </SectionCard>
      ) : null}
      {languages.length > 0 ? (
        <SectionCard title="Languages" icon={Languages}>
          <LanguagesTable languages={languages} />
        </SectionCard>
      ) : null}
      {/* Always empty until lessons can be booked and reviewed. */}
      <SectionCard title="Reviews" icon={Star}>
        <EmptyState>This tutor does not have any reviews yet.</EmptyState>
      </SectionCard>
    </>
  );
}

const SUBJECTS_SHOWN = 4;

function Header({
  profile,
  subjects,
  isDbsVerified,
  contact,
  isFavourite,
}: {
  profile: PublicProfile;
  subjects: string[];
  isDbsVerified: boolean;
  contact: Contact;
  isFavourite: boolean | null;
}) {
  const { preferredName, title, photoUrl, videoUrl } = profile;
  const others = subjects.length - SUBJECTS_SHOWN;
  return (
    <section aria-label="Overview" className={cn(panelStyle, "space-y-6")}>
      {title ? (
        <p className="font-medium wrap-anywhere md:text-lg">{title}</p>
      ) : null}
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0 space-y-4">
          <div className="flex items-start gap-5">
            <PhotoFrame
              url={photoUrl}
              alt={`${preferredName}'s profile photo`}
              className="size-32 md:size-40"
            >
              {isFavourite === null ? null : (
                <FavouriteButton
                  tutorId={profile.id}
                  name={preferredName}
                  isFavourite={isFavourite}
                  className="absolute -top-2 -right-2"
                />
              )}
            </PhotoFrame>
            <div className="min-w-0 space-y-3 text-sm text-brand-slate">
              <p className="flex items-center gap-1 break-words">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {profile.town}
              </p>
              <p className="break-words">
                {subjects.length > 0
                  ? subjects.slice(0, SUBJECTS_SHOWN).join(", ")
                  : "Subjects not listed"}
                {others > 0 ? ` and ${others} more` : null}
              </p>
              <p>No reviews yet</p>
              {videoUrl ? (
                <IntroVideo url={videoUrl} name={preferredName} />
              ) : null}
            </div>
          </div>
          <Facts
            title="Profile"
            rows={[
              { label: "Joined", value: joinedLabel(profile.createdAt) },
              {
                label: "Last Online",
                value: lastOnlineLabel(profile.lastOnlineAt),
              },
            ]}
          />
        </div>
        <div className="min-w-0 space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <Facts title="Tutoring" rows={tutoringFacts(profile)} />
            <Facts
              title="Qualifications"
              rows={[
                ...studyFacts(profile),
                {
                  label: "DBS Verified",
                  value: yesNo(isDbsVerified),
                  icon: BadgeCheck,
                },
              ]}
            />
          </div>
          {contact === "hidden" ? null : (
            <ContactBox name={preferredName} isDisabled={contact === "own"} />
          )}
        </div>
      </div>
    </section>
  );
}

/** Messages are not built yet. */
function ContactBox({
  name,
  isDisabled,
}: {
  name: string;
  isDisabled: boolean;
}) {
  const label = (
    <>
      <MessageSquareText aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-left">Message {name}</span>
      <ArrowRight aria-hidden="true" />
    </>
  );
  return (
    <div className="rounded-3xl border border-[#d8c49a] bg-linear-to-b from-[#fff8ec] to-white p-5 shadow-sm">
      <h3 className="inline-flex items-center gap-2 rounded-full border border-[#ead8b6] bg-white px-3 py-1 text-xs font-semibold tracking-widest text-[#855c10] uppercase">
        <Sparkles className="size-3.5" aria-hidden="true" />
        Contact
      </h3>
      <p className="my-4 text-sm text-brand-slate">
        Reach out about subject fit, learning goals, lesson style, and
        availability before booking.
      </p>
      {isDisabled ? (
        <Button className="w-full" disabled>
          {label}
        </Button>
      ) : (
        <PlaceholderLink className={cn(buttonVariants(), "w-full")}>
          {label}
        </PlaceholderLink>
      )}
    </div>
  );
}
