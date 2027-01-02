import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BackLink } from "@/components/profile/back-link";
import { RoundIcon } from "@/components/profile/cards";
import { activityCenterPath } from "@/lib/session";

/** A page opened from the activity center, such as a list of people. */
export function ListPage({
  userId,
  title,
  intro,
  aside,
  children,
}: {
  userId: string;
  title: string;
  intro: string;
  /** Beside the title. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <BackLink
        label="Back to Activity Center"
        href={activityCenterPath(userId)}
      />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
          <p className="max-w-3xl text-sm leading-6 text-brand-slate">
            {intro}
          </p>
        </header>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** A suggestion, with a button. */
export function TipBand({
  icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-brand-teal-line bg-brand-teal-soft p-5 md:flex-row md:items-center md:justify-between">
      <div className="flex gap-4">
        <RoundIcon icon={icon} className="bg-card" />
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-brand-slate">{text}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** What to show before there is anyone to list. */
export function EmptyList({
  icon: Icon,
  title,
  text,
  ideas,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  ideas: { icon: LucideIcon; title: string; text: string }[];
  children: ReactNode;
}) {
  return (
    <section className="grid gap-8 rounded-xl border bg-card p-8 shadow-sm lg:grid-cols-[220px_minmax(0,1fr)] lg:items-center">
      <div className="mx-auto flex size-48 items-center justify-center rounded-full bg-muted text-brand-teal-dark">
        <Icon className="size-24" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div className="text-center lg:text-left">
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-brand-slate">
          {text}
        </p>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {ideas.map(({ icon: IdeaIcon, title, text }) => (
            <li key={title}>
              <IdeaIcon
                className="mx-auto size-8 text-brand-teal-dark lg:mx-0"
                aria-hidden="true"
              />
              <h3 className="mt-3 text-sm font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-5 text-brand-slate">{text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
