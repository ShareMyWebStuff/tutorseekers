import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  Lightbulb,
  MapPin,
  PencilLine,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { joinedLabel } from "@/lib/profile/labels";
import type { OwnProfile } from "@/lib/profile/read";
import { cn } from "@/lib/utils";
import { panelStyle, profileButton, RoundIcon } from "./cards";
import { MediaNotes, ProfilePhoto, type MediaSummary } from "./header-card";

const tips = [
  {
    icon: PencilLine,
    title: "Be specific",
    text: "Share the subjects, level and goals you need help with.",
  },
  {
    icon: BookOpen,
    title: "Include key details",
    text: "Let tutors know about availability, preferred lesson format and any learning challenges.",
  },
  {
    icon: CheckCircle2,
    title: "Update your profile",
    text: "Keeping your profile up to date helps tutors find and message you more easily.",
  },
];

/** What parents and students see. */
export function FamilyProfile({
  profile,
  media,
  accountType,
  aboutHref,
  overviewHref,
  publicHref,
  guideHref,
}: {
  profile: OwnProfile;
  media: MediaSummary;
  accountType: string;
  aboutHref: string;
  overviewHref: string;
  /** What tutors see. */
  publicHref: string;
  guideHref: string;
}) {
  const aboutYou = profile.about.text.aboutYou;
  return (
    <>
      <FamilyHeader
        name={profile.preferredName}
        accountType={accountType}
        town={profile.town}
        words={
          profile.title.text ||
          aboutYou ||
          "Tell tutors what support you are looking for."
        }
        joined={joinedLabel(profile.createdAt)}
        // People only see their own profile here.
        lastOnline="Now"
        photo={
          <div className="space-y-4">
            <ProfilePhoto media={media} className="size-52" />
            <MediaNotes notes={media.notes} />
          </div>
        }
        action={
          <Link href={overviewHref} className={profileButton}>
            Edit profile
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
        <div className="space-y-5">
          <section className={panelStyle}>
            <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
              <div className="flex gap-4">
                <RoundIcon icon={UserRound} />
                <div>
                  <h2 className="text-lg font-semibold">About You</h2>
                  <p className="mt-1 text-sm text-brand-slate">
                    Tell tutors a little more about what you are looking for.
                  </p>
                </div>
              </div>
              <Link
                href={aboutHref}
                aria-label="Edit About You"
                className={cn(profileButton, "self-end sm:self-start")}
              >
                Edit
              </Link>
            </div>
            <p className="mt-6 rounded-lg border border-dashed bg-[#fbfdff] p-5 leading-7 wrap-anywhere whitespace-pre-wrap">
              {aboutYou ||
                "Tell tutors a little more about what you are looking for."}
            </p>
          </section>

          <section
            className={cn(
              panelStyle,
              "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
            )}
          >
            <div className="flex gap-4">
              <RoundIcon icon={Eye} />
              <div>
                <h2 className="text-lg font-semibold">What tutors can see</h2>
                <p className="mt-1 text-sm text-brand-slate">
                  This is how your profile appears to tutors.
                </p>
              </div>
            </div>
            <Link
              href={publicHref}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "text-brand-teal-dark",
              )}
            >
              <Eye aria-hidden="true" />
              Preview profile
            </Link>
          </section>
        </div>

        <aside
          aria-labelledby="family-tips"
          className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-6 text-brand-ink shadow-sm"
        >
          <h2
            id="family-tips"
            className="flex items-center gap-3 text-lg font-semibold"
          >
            <Lightbulb
              className="size-6 shrink-0 text-brand-teal-dark"
              aria-hidden="true"
            />
            Tips for getting the best tutor
          </h2>
          <ul className="mt-7 space-y-7">
            {tips.map(({ icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <RoundIcon icon={icon} />
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-brand-slate">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <Link
            href={guideHref}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-8 w-full text-brand-teal-dark",
            )}
          >
            View full guidance
            <ArrowRight aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </>
  );
}

/** The top of a parent's or student's profile, for them and for tutors. */
export function FamilyHeader({
  name,
  accountType,
  town,
  words,
  joined,
  lastOnline,
  photo,
  action,
}: {
  name: string;
  accountType: string;
  town: string;
  words: string;
  joined: string;
  lastOnline: string;
  photo: ReactNode;
  action?: ReactNode;
}) {
  const facts = [
    { icon: CalendarDays, label: "Joined", value: joined },
    { icon: Clock, label: "Last online", value: lastOnline },
  ];
  return (
    <section
      className={cn(
        panelStyle,
        "grid gap-8 lg:grid-cols-[208px_minmax(0,1fr)_minmax(260px,380px)]",
      )}
    >
      {photo}
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="min-w-0 text-3xl font-semibold break-words">{name}</h2>
          <span className="rounded-full bg-[#dff7ef] px-3 py-1 text-sm font-semibold text-brand-teal-dark">
            {accountType}
          </span>
        </div>
        <p className="flex items-center gap-2 text-sm font-medium text-brand-slate">
          <MapPin className="size-4" aria-hidden="true" />
          {town}
        </p>
        <p className="max-w-xl leading-7 wrap-anywhere whitespace-pre-wrap">
          {words}
        </p>
      </div>
      <div className="lg:border-l lg:pl-10">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold">Profile details</h3>
          {action}
        </div>
        <dl className="mt-8 space-y-7 text-sm font-semibold">
          {facts.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4"
            >
              <dt className="flex items-center gap-3">
                <Icon className="size-5 text-brand-slate" aria-hidden="true" />
                {label}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
