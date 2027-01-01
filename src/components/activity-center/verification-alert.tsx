import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";

/** Shown to every tutor for now, as verification is not built yet. */
export function VerificationAlert() {
  return (
    <section className="rounded-2xl border border-[#b7e3dc] bg-[#e6f4f1] p-6 text-[#1c4966] shadow-[0_10px_30px_rgba(8,24,35,0.05)]">
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_1px_auto] md:items-center">
        <div className="flex items-center gap-6">
          <span className="relative flex size-20 shrink-0 items-center justify-center rounded-full bg-brand-teal text-white shadow-[0_14px_28px_rgba(31,167,160,0.24)]">
            <span className="absolute -bottom-3 size-7 rounded-br-full bg-brand-teal" />
            <ShieldCheck className="relative size-11" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl leading-tight font-semibold">
                Get verified to start tutoring
              </h2>
              <span className="rounded-full border border-[#b7e3dc] bg-white/80 px-3 py-1 text-xs font-semibold text-[#0f7990]">
                Recommended next step
              </span>
            </div>
            <p className="mt-3 max-w-3xl leading-7 text-[#1c4966]/85">
              Complete your verification so families can trust your profile and
              you can start receiving bookings.
            </p>
            <p className="mt-3 flex items-center gap-2 text-sm text-[#1c4966]/85">
              <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
              Required before you can accept bookings.
            </p>
          </div>
        </div>
        <div className="hidden h-20 w-px bg-[#b7e3dc] md:block" />
        <PlaceholderLink
          className={buttonVariants({ className: "w-full px-8 md:w-auto" })}
        >
          Get verified
          <ArrowRight aria-hidden="true" />
        </PlaceholderLink>
      </div>
    </section>
  );
}
