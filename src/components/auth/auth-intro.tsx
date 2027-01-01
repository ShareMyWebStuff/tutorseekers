import { ShieldCheckIcon, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Sits beside the sign-in or sign-up form, or above it on a phone. */
export function AuthIntro({
  label,
  title,
  text,
  points,
  note,
}: {
  label: string;
  title: ReactNode;
  text: string;
  points: { Icon: LucideIcon; title: string; text: string }[];
  note: string;
}) {
  return (
    <section className="max-w-3xl">
      <p className="text-sm font-semibold tracking-[0.2em] text-brand-teal uppercase">
        {label}
      </p>
      <h1 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.8rem] lg:leading-[1.04]">
        {title}
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
        {text}
      </p>
      <div className="mt-7 grid gap-5 md:grid-cols-3">
        {points.map(({ Icon, title, text }) => (
          <div key={title} className="md:border-r md:pr-5 md:last:border-r-0">
            <span className="flex size-14 items-center justify-center rounded-xl bg-brand-teal/10 text-brand-teal">
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base leading-6 font-semibold">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {text}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-teal-soft px-4 py-3 text-sm">
        <ShieldCheckIcon
          className="size-5 shrink-0 text-brand-teal"
          aria-hidden="true"
        />
        {note}
      </div>
    </section>
  );
}
