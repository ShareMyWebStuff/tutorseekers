import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { panelStyle } from "./cards";

/** The back button, title and numbered steps around the photo and video pages. */
export function MediaFrame({
  back,
  title,
  intro,
  steps,
  children,
}: {
  back: { label: string; href: string };
  title: string;
  intro: string;
  steps: string[];
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <Link
        href={back.href}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "border-border text-brand-ink",
        )}
      >
        <ArrowLeft aria-hidden="true" />
        {back.label}
      </Link>
      <div className={cn(panelStyle, "space-y-6 md:p-7")}>
        <header className="space-y-3">
          <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
          <p className="text-sm text-brand-slate">{intro}</p>
        </header>
        <ol className="space-y-3 rounded-xl border border-[#b9d4f3] bg-[#f8fbff] p-5">
          {steps.map((step, index) => (
            <li key={step} className="flex items-start gap-4 font-medium">
              <span
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        {children}
      </div>
    </div>
  );
}
