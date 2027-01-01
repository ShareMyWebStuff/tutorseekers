import {
  BadgeCheck,
  Camera,
  Car,
  GraduationCap,
  House,
  Monitor,
  UserRound,
  Video,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { MaybeLink } from "@/components/maybe-link";
import { buttonVariants } from "@/components/ui/button";
import type { OwnProfile } from "@/lib/profile/read";
import { travelOptions } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { panelStyle, ReviewNote, StatusBadge } from "./cards";

const roundButton =
  "inline-flex size-10 items-center justify-center rounded-full border bg-card text-brand-ink shadow-sm transition-colors hover:bg-muted";

/** What the profile page needs to know about someone's photos and videos. */
export type MediaSummary = {
  /** The approved photo they chose, if any. */
  photoUrl: string | null;
  photosHref: string;
  /** Tutors only. */
  videosHref?: string;
  /** What an admin has turned down, and why. */
  notes: { label: string; note: string; href: string }[];
};

/** Their photo, or an outline of a person until they have one. */
export function ProfilePhoto({
  media: { photoUrl, photosHref },
  className,
}: {
  media: MediaSummary;
  className?: string;
}) {
  return (
    <div className={cn("relative shrink-0", className)}>
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt="Your profile photo"
          width={1024}
          height={1024}
          unoptimized
          className="size-full rounded-2xl border-2 object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center rounded-2xl border-2 bg-linear-to-br from-[#eef4fa] to-[#dde9f4]">
          <UserRound className="size-1/2 text-[#86a4bd]" aria-hidden="true" />
        </div>
      )}
      <Link
        href={photosHref}
        aria-label="Manage profile photo"
        className={cn(roundButton, "absolute -top-2 -right-2")}
      >
        <Camera className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

/** Photos and videos an admin has turned down. */
export function MediaNotes({ notes }: Pick<MediaSummary, "notes">) {
  return notes.map(({ label, note, href }) => (
    <div key={label} className="space-y-1">
      <div className="flex justify-between gap-3 text-sm font-semibold">
        <p>{label}</p>
        <Link href={href} className="underline" aria-label={`View ${label}`}>
          View
        </Link>
      </div>
      <ReviewNote id={`${label.replace(" ", "-")}-note`} note={note} />
    </div>
  ));
}

export const joinedLabel = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
  });

const yesNo = (value: boolean) => (value ? "Yes" : "No");

type Row = { label: string; value: string; icon?: LucideIcon };

/** For tutors and admins. Only a tutor has the tutoring details. */
export function HeaderCard({
  profile,
  media,
  isTutor,
  editHref,
}: {
  profile: OwnProfile;
  media: MediaSummary;
  isTutor: boolean;
  editHref: string;
}) {
  const { title } = profile;
  const tutoring: Row[] = [
    { label: "Home", value: yesNo(profile.teachesAtHome), icon: House },
    {
      label: "Travel",
      value:
        travelOptions.find(({ miles }) => miles === profile.travelMiles)
          ?.label ?? "-",
      icon: Car,
    },
    { label: "Online", value: yesNo(profile.teachesOnline), icon: Monitor },
  ];
  const qualifications: Row[] = [
    {
      label: "Teacher",
      value: yesNo(profile.qualifiedTeacher),
      icon: GraduationCap,
    },
    {
      label: "Student",
      value: yesNo(profile.inEducation),
      icon: GraduationCap,
    },
    { label: "Degree", value: yesNo(profile.hasDegree), icon: GraduationCap },
    // Nobody can add a DBS check yet.
    { label: "DBS", value: "No", icon: BadgeCheck },
    { label: "DBS Verified", value: "No", icon: BadgeCheck },
  ];
  return (
    <section className={panelStyle}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        {title.text ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <p className="flex min-w-0 items-start gap-2 font-medium md:text-lg">
              <BadgeCheck
                className="mt-1 size-5 shrink-0 text-brand-teal-dark"
                aria-hidden="true"
              />
              <span className="min-w-0 wrap-anywhere">{title.text}</span>
            </p>
            {isTutor ? <StatusBadge status={title.status} /> : null}
          </div>
        ) : null}
        <MaybeLink
          href={editHref}
          aria-label="Edit profile details"
          className={cn(buttonVariants({ size: "sm" }), "ml-auto")}
        >
          Edit
        </MaybeLink>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(240px,0.9fr)_minmax(0,1.7fr)] lg:gap-12">
        <div className="min-w-0 space-y-4">
          <div className="flex min-w-0 items-start gap-4">
            <ProfilePhoto media={media} className="size-32" />
            <div className="min-w-0 space-y-2">
              <h2 className="text-lg font-medium break-words md:text-xl">
                {profile.preferredName}
              </h2>
              <p className="text-sm break-words text-brand-slate">
                {profile.town}
              </p>
              {media.videosHref ? (
                <Link
                  href={media.videosHref}
                  aria-label="Manage introduction video"
                  className={cn(roundButton, "rounded-xl text-brand-teal-dark")}
                >
                  <Video className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
          <MediaNotes notes={media.notes} />
        </div>
        {isTutor ? (
          <div className="grid gap-8 sm:grid-cols-2 lg:gap-12">
            <Facts title="Tutoring" rows={tutoring} />
            <Facts title="Qualifications" rows={qualifications} />
          </div>
        ) : (
          <Facts
            title="Profile"
            rows={[
              { label: "Joined", value: joinedLabel(profile.createdAt) },
              // People only see their own profile here.
              { label: "Last Online", value: "Now" },
            ]}
          />
        )}
      </div>
    </section>
  );
}

function Facts({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="divide-y">
        {rows.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 py-2"
          >
            <dt className="flex items-center gap-2 text-xs tracking-wide text-brand-slate uppercase">
              {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
              {label}
            </dt>
            <dd className="text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
