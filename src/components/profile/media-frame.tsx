import type { ComponentProps } from "react";
import { PageFrame } from "./page-frame";

/** Adds numbered steps to the photo and video pages. */
export function MediaFrame({
  steps,
  children,
  ...frame
}: ComponentProps<typeof PageFrame> & { steps: string[] }) {
  return (
    <PageFrame {...frame}>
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
    </PageFrame>
  );
}
