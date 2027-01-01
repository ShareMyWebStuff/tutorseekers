import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  ClipboardList,
  Clock,
  GraduationCap,
  MessageCircle,
  Star,
  Video,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  SmallTip,
  SupportBand,
  TipCard,
  type Tip,
} from "@/components/guidance/tips";
import { MaybeLink } from "@/components/maybe-link";
import { BackLink } from "@/components/profile/back-link";
import { panelStyle } from "@/components/profile/cards";
import { arrowLink, Progress } from "@/components/profile/progress";
import { buttonVariants } from "@/components/ui/button";
import { getTutorParts, tutorLinks } from "@/lib/profile/tutor";
import { profilePath, publicProfilePath, requireTutor } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile Tips" };

type Action = { label: string; href?: string };

export default async function TipsPage({
  params,
}: PageProps<"/member/[userId]/profile/tips">) {
  const { id } = await requireTutor((await params).userId, "tips");
  const { progress } = await getTutorParts(id);
  const links = tutorLinks(id);

  const topTips: (Tip & { action?: Action })[] = [
    {
      title: "Add a clear, friendly photo",
      text: "A professional photo helps build trust and makes you more approachable.",
      icon: Camera,
      tint: "bg-[#dff7ef]",
      iconColor: "text-brand-teal-dark",
      action: { label: "Manage photos", href: links.photos },
    },
    {
      title: "Write a great bio",
      text: "Tell students about your experience, teaching style and what they can expect from lessons.",
      icon: ClipboardList,
      tint: "bg-[#ece6ff]",
      iconColor: "text-[#7c3aed]",
      action: { label: "Edit about you", href: links.about },
    },
    {
      title: "Focus your subjects",
      text: "Specialise in the subjects and levels you teach best. Quality over quantity.",
      icon: BookOpen,
      tint: "bg-[#dceeff]",
      iconColor: "text-[#2e8ad1]",
      action: { label: "Edit subjects", href: links.subjects },
    },
    {
      title: "Show relevant qualifications",
      text: "Add the qualifications that are relevant to the subjects and levels you teach.",
      icon: GraduationCap,
      tint: "bg-[#fff1c7]",
      iconColor: "text-[#e5a126]",
      action: {
        label: "Add a qualification",
        href: `${links.qualifications}/add`,
      },
    },
    {
      title: "Explain your teaching approach",
      text: "Share your teaching style, lesson structure and how you help students progress.",
      icon: MessageCircle,
      tint: "bg-[#dff7ef]",
      iconColor: "text-brand-teal-dark",
      action: { label: "Edit teaching methods", href: links.about },
    },
    {
      title: "Respond quickly",
      text: "Quick replies lead to more bookings. Aim to respond within 24 hours.",
      icon: Clock,
      tint: "bg-[#ffe4ef]",
      iconColor: "text-[#df5d93]",
    },
  ];
  const moreTips: (Pick<Tip, "title" | "text" | "icon"> & {
    action: Action;
  })[] = [
    {
      title: "Get great reviews",
      text: "Reviews build trust. Ask happy students or parents to leave a review after lessons.",
      icon: Star,
      // Reviews are not built yet.
      action: { label: "Find out how" },
    },
    {
      title: "Keep your availability up to date",
      text: "Up-to-date availability makes it easier for students to find and book you.",
      icon: CalendarDays,
      action: { label: "Manage availability", href: links.availability },
    },
    {
      title: "Add a video introduction",
      text: "A short video helps students connect with you before they message you.",
      icon: Video,
      action: { label: "Manage videos", href: links.videos },
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <BackLink label="Back to Profile" href={profilePath(id)} />
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold md:text-4xl">Profile Tips</h1>
        <p className="text-sm text-brand-slate">
          Improve your profile to get more views, enquiries and bookings.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-6">
          <section className={panelStyle}>
            <h2 className="text-xl font-semibold">
              A great profile gets you noticed
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-brand-slate">
              Students and parents use your profile to decide if you&apos;re the
              right tutor for them. Follow these tips to stand out and get more
              enquiries.
            </p>
            <Link
              href={profilePath(id)}
              className={cn(buttonVariants(), "mt-5")}
            >
              Edit my profile
            </Link>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold">
              Top tips to improve your profile
            </h2>
            <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {topTips.map(({ action, ...tip }, index) => (
                <TipCard key={tip.title} tip={tip} number={index + 1}>
                  {action ? <ActionLink {...action} /> : null}
                </TipCard>
              ))}
            </ol>
          </section>
        </div>
        <aside aria-label="Your progress" className="space-y-5">
          <Progress
            progress={progress}
            links={links}
            publicHref={publicProfilePath(id)}
            hasTipsLink={false}
          />
        </aside>
      </div>

      <section className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-6">
        <h2 className="text-lg font-semibold">More ways to get noticed</h2>
        <ul className="mt-5 grid gap-6 md:grid-cols-3">
          {moreTips.map(({ action, ...tip }) => (
            <SmallTip key={tip.title} {...tip}>
              <ActionLink {...action} />
            </SmallTip>
          ))}
        </ul>
      </section>

      <SupportBand
        title="Need more help?"
        text="Our tutor support team is here to help you build the best profile possible."
      />
    </div>
  );
}

function ActionLink({ label, href }: Action) {
  return (
    <MaybeLink href={href} className={arrowLink}>
      {label}
      <ArrowRight className="size-4" aria-hidden="true" />
    </MaybeLink>
  );
}
