import { Home, IdCard, ShieldCheck, Star, Users } from "lucide-react";
import type { Metadata } from "next";
import { MaybeLink } from "@/components/maybe-link";
import { BackLink } from "@/components/profile/back-link";
import { panelStyle, RoundIcon } from "@/components/profile/cards";
import { buttonVariants } from "@/components/ui/button";
import { DbsBadge } from "@/components/verification/dbs-badge";
import { getOwnDbs } from "@/lib/profile/dbs";
import {
  activityCenterPath,
  requireVerification,
  verificationPath,
} from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Verification & Safety" };

/** Where tutors prove who they are. Only the DBS check is built so far. */
export default async function VerificationPage({
  params,
}: PageProps<"/member/[userId]/verification">) {
  const { id } = await requireVerification((await params).userId);
  const certificates = await getOwnDbs(id);
  const dbs =
    certificates.find(({ status }) => status === "verified") ?? certificates[0];

  const groups = [
    {
      icon: IdCard,
      title: "Confirm your identity",
      text: "We match your photo with your ID to confirm you are who you say you are. This helps protect students and ensures a safe learning environment.",
      steps: [
        {
          title: "Photo of you",
          text: "Upload a recent photo so we can confirm it matches your ID.",
          action: "Add",
        },
        {
          title: "Proof of ID",
          text: "Upload a passport or driving licence so we can verify your name and identity.",
          action: "Add",
        },
      ],
    },
    {
      icon: Home,
      title: "Confirm your address",
      text: "We verify where you're based so we can maintain accurate records and support safeguarding if needed.",
      steps: [
        {
          title: "Proof of address",
          text: "Upload a current document that confirms where you live.",
          action: "Add",
        },
      ],
    },
    {
      icon: Users,
      title: "Build trust with references",
      text: "References help demonstrate your reliability and professionalism to families.",
      steps: [
        {
          title: "References",
          text: "Add two referees who can vouch for your reliability and professionalism.",
          action: "Request",
        },
      ],
    },
    {
      icon: Star,
      title: "Add a DBS check (optional but recommended)",
      text: "A DBS can increase trust with families and improve your chances of being chosen.",
      steps: [
        {
          title: "DBS certificate",
          text: "Upload your DBS certificate so we can verify your status.",
          action: dbs ? "View" : "Add",
          badge: dbs ? <DbsBadge status={dbs.status} /> : null,
          href: verificationPath(id, dbs ? "dbs" : "dbs/add"),
        },
      ],
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <BackLink label="Back to Activity Center" href={activityCenterPath(id)} />
      <header
        className={cn(
          panelStyle,
          "flex flex-col gap-5 sm:flex-row sm:items-center",
        )}
      >
        <RoundIcon icon={ShieldCheck} className="size-20 [&_svg]:size-11" />
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold md:text-3xl">
            Get verified to start tutoring safely
          </h1>
          <p className="text-sm text-brand-slate">
            Help us confirm your identity so students and parents can trust who
            they&apos;re learning with. You must complete verification before
            you can accept bookings.
          </p>
        </div>
      </header>
      <section className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-6">
        <h2 className="text-lg font-semibold">Why we verify tutors</h2>
        <p className="mt-1 text-sm leading-6">
          To keep students safe and maintain trust on TutorSeekers, we verify
          every tutor&apos;s identity and address. This ensures everyone on the
          platform is genuine and accountable.
        </p>
      </section>
      {groups.map(({ icon, title, text, steps }) => (
        <section key={title} className={cn(panelStyle, "space-y-4")}>
          <div className="flex items-start gap-4">
            <RoundIcon icon={icon} />
            <div className="min-w-0">
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-brand-slate">{text}</p>
            </div>
          </div>
          <ul className="divide-y rounded-xl border">
            {steps.map((step) => (
              <li
                key={step.title}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-brand-slate">{step.text}</p>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3">
                  {"badge" in step ? step.badge : null}
                  <MaybeLink
                    href={"href" in step ? step.href : undefined}
                    aria-label={`${step.action} ${step.title}`}
                    className={buttonVariants({
                      size: "sm",
                      className: "min-w-24",
                    })}
                  >
                    {step.action}
                  </MaybeLink>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
