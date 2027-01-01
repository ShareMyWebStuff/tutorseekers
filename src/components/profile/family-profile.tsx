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
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import type { OwnProfile } from "@/lib/profile/read";
import { cn } from "@/lib/utils";
import { panelStyle, RoundIcon } from "./cards";
import {
  joinedLabel,
  MediaNotes,
  ProfilePhoto,
  type MediaSummary,
} from "./header-card";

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
}: {
  profile: OwnProfile;
  media: MediaSummary;
  accountType: string;
  aboutHref: string;
  overviewHref: string;
}) {
  const aboutYou = profile.about.text.aboutYou;
  const facts = [
    {
      icon: CalendarDays,
      label: "Joined",
      value: joinedLabel(profile.createdAt),
    },
    // People only see their own profile here.
    { icon: Clock, label: "Last online", value: "Now" },
  ];
  return (
    <>
      <section
        className={cn(
          panelStyle,
          "grid gap-8 lg:grid-cols-[208px_minmax(0,1fr)_minmax(260px,380px)]",
        )}
      >
        <div className="space-y-4">
          <ProfilePhoto media={media} className="size-52" />
          <MediaNotes notes={media.notes} />
        </div>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="min-w-0 text-3xl font-semibold break-words">
              {profile.preferredName}
            </h2>
            <span className="rounded-full bg-[#dff7ef] px-3 py-1 text-sm font-semibold text-brand-teal-dark">
              {accountType}
            </span>
          </div>
          <p className="flex items-center gap-2 text-sm font-medium text-brand-slate">
            <MapPin className="size-4" aria-hidden="true" />
            {profile.town}
          </p>
          <p className="max-w-xl leading-7 wrap-anywhere whitespace-pre-wrap">
            {profile.title.text ||
              aboutYou ||
              "Tell tutors what support you are looking for."}
          </p>
        </div>
        <div className="lg:border-l lg:pl-10">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-lg font-semibold">Profile details</h3>
            <Link href={overviewHref} className={buttonVariants()}>
              Edit profile
            </Link>
          </div>
          <dl className="mt-8 space-y-7 text-sm font-semibold">
            {facts.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4"
              >
                <dt className="flex items-center gap-3">
                  <Icon
                    className="size-5 text-brand-slate"
                    aria-hidden="true"
                  />
                  {label}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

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
                className={buttonVariants()}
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
            <PlaceholderLink
              className={cn(
                buttonVariants({ variant: "outline" }),
                "text-brand-teal-dark",
              )}
            >
              <Eye aria-hidden="true" />
              Preview profile
            </PlaceholderLink>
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
          <PlaceholderLink
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-8 w-full text-brand-teal-dark",
            )}
          >
            View full guidance
            <ArrowRight aria-hidden="true" />
          </PlaceholderLink>
        </aside>
      </div>
    </>
  );
}
