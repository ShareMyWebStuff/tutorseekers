import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type Tip = {
  title: string;
  text: string;
  icon: LucideIcon;
  /** The circle behind the icon. */
  tint: string;
  iconColor: string;
};

/** A numbered tip. */
export function TipCard({
  tip: { title, text, icon: Icon, tint, iconColor },
  number,
  children,
}: {
  tip: Tip;
  number: number;
  children?: ReactNode;
}) {
  return (
    <li className="relative rounded-xl border bg-card p-5 shadow-sm">
      <span
        aria-hidden="true"
        className="absolute top-4 left-4 flex size-7 items-center justify-center rounded-full bg-brand-teal-dark text-xs font-semibold text-white"
      >
        {number}
      </span>
      <span
        className={cn(
          "mx-auto flex size-20 items-center justify-center rounded-full",
          tint,
          iconColor,
        )}
      >
        <Icon className="size-10" aria-hidden="true" />
      </span>
      <h3 className="mt-5 font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-brand-slate">{text}</p>
      {children}
    </li>
  );
}

/** A shorter tip, beside its icon. */
export function SmallTip({
  title,
  text,
  icon: Icon,
  children,
}: Pick<Tip, "title" | "text" | "icon"> & { children?: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-card text-brand-teal-dark">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-5 text-brand-slate">{text}</p>
        {children}
      </div>
    </li>
  );
}

/** There is no contact page yet. */
export function SupportBand({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-[#f3d58a] bg-[#fff8e6] p-5 md:flex-row md:items-center md:justify-between">
      <div className="flex gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fff1c7] text-[#b46b00]">
          <Star className="size-7" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-brand-slate">{text}</p>
        </div>
      </div>
      <PlaceholderLink
        className={cn(buttonVariants({ variant: "outline" }), "text-brand-ink")}
      >
        Contact support
      </PlaceholderLink>
    </section>
  );
}
