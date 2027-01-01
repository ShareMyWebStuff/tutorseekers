import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BackLink } from "./back-link";
import { panelStyle } from "./cards";

/** The back button, title and white box around a page opened from elsewhere. */
export function PageFrame({
  back,
  title,
  intro,
  children,
}: {
  back: { label: string; href: string };
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <BackLink {...back} />
      <div className={cn(panelStyle, "space-y-6 md:p-7")}>
        <header className="space-y-3">
          <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
          <p className="text-sm text-brand-slate">{intro}</p>
        </header>
        {children}
      </div>
    </div>
  );
}
