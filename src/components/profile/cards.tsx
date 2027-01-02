import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { MaybeLink } from "@/components/maybe-link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { ReviewStatus } from "@/lib/profile/read";
import { cn } from "@/lib/utils";

/** The boxes and headings the profile pages are made of. */

export const panelStyle =
  "min-w-0 rounded-xl border bg-card p-6 text-brand-ink shadow-sm";

/** Every orange button on the profile page, so they are all one size. */
export const profileButton = buttonVariants({ className: "min-w-36" });

export function CardHeading({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <h2 className="flex min-w-0 items-center gap-2 text-lg font-semibold text-brand-ink">
      <Icon
        className="size-5 shrink-0 text-brand-teal-dark"
        aria-hidden="true"
      />
      {children}
    </h2>
  );
}

export function RoundIcon({
  icon: Icon,
  className,
}: {
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-full bg-[#dff7ef] text-brand-teal-dark",
        className,
      )}
    >
      <Icon className="size-6" aria-hidden="true" />
    </span>
  );
}

/** A part of the profile, with its button. No `href` if it is not built yet. */
export function SectionCard({
  title,
  icon,
  badge,
  action,
  children,
}: {
  title: string;
  icon: LucideIcon;
  badge?: ReactNode;
  action?: { label: string; href?: string };
  children: ReactNode;
}) {
  return (
    <section className={panelStyle}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <CardHeading icon={icon}>{title}</CardHeading>
          {badge}
        </div>
        {action ? (
          <MaybeLink
            href={action.href}
            aria-label={`${action.label} ${title}`}
            className={cn(profileButton, "ml-auto")}
          >
            {action.label}
          </MaybeLink>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed bg-[#f8fafc] px-4 py-5 text-sm text-brand-slate">
      {children}
    </p>
  );
}

const statusBadges = {
  pending: {
    label: "Pending verification",
    style: "bg-muted text-brand-slate hover:bg-muted",
  },
  rejected: {
    label: "Changes rejected",
    style:
      "border-destructive bg-card text-destructive hover:bg-card hover:text-destructive",
  },
};

/** Shown while something needs attention. */
export function StatusBadge({ status }: { status: ReviewStatus }) {
  if (status !== "pending" && status !== "rejected") return null;
  const { label, style } = statusBadges[status];
  return <Badge className={style}>{label}</Badge>;
}

/** Why an admin turned something down. */
export function ReviewNote({ id, note }: { id: string; note: string }) {
  return (
    <p
      id={id}
      className="rounded-lg border border-[#f4c98b] bg-[#fff8ea] p-3 text-sm wrap-anywhere text-[#7a4a05]"
    >
      <span className="font-semibold">Changes needed:</span> {note}
    </p>
  );
}
