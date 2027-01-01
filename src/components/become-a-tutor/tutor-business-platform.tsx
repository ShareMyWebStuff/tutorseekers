import {
  BookOpenText,
  CalendarDays,
  CreditCard,
  PenTool,
  PoundSterling,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import { Card, CardContent } from "@/components/ui/card";

const tutorBusinessBenefits = [
  {
    icon: PoundSterling,
    title: "More income",
    description:
      "Keep 100% of your live lesson fees. No commission, no subscription.",
    className: "bg-brand-teal/10 text-brand-teal",
  },
  {
    icon: ShieldCheck,
    title: "More freedom",
    description:
      "Use TutorSeekers for free with your own students. No lock-in, no hassle.",
    className: "bg-primary/10 text-primary",
  },
  {
    icon: Users,
    title: "More students",
    description:
      "Get discovered by students actively looking for a tutor like you.",
    className: "bg-brand-orange/10 text-brand-orange",
  },
  {
    icon: BookOpenText,
    title: "Less admin",
    description:
      "Everything you need to run your tutoring business in one place.",
    className: "bg-primary/10 text-primary",
  },
] as const;

const tutorBusinessSteps = [
  {
    icon: UserRound,
    title: "Create your profile",
    description:
      "Add your subjects, experience, qualifications and availability.",
  },
  {
    icon: Search,
    title: "Get discovered",
    description: "Students find you through search and send enquiries.",
  },
  {
    icon: CalendarDays,
    title: "Teach and manage",
    description: "Book lessons, share resources and communicate securely.",
  },
  {
    icon: PoundSterling,
    title: "Get paid",
    description:
      "Receive secure payments via Stripe. You keep your live lesson earnings.",
  },
] as const;

const tutorBusinessTools = [
  {
    icon: Video,
    title: "Video lessons",
    description:
      "Teach live online with HD video, screen sharing and recording.",
  },
  {
    icon: PenTool,
    title: "Interactive whiteboard",
    description:
      "Use a built-in whiteboard for explanations and collaboration.",
  },
  {
    icon: BookOpenText,
    title: "Lesson notes",
    description: "Keep lesson notes organised and easy to find.",
  },
  {
    icon: CreditCard,
    title: "Secure payments",
    description: "Get paid securely via Stripe. Students pay directly to you.",
  },
  {
    icon: PoundSterling,
    title: "Track your earnings",
    description: "See your income, lesson history and performance at a glance.",
  },
  {
    icon: CalendarDays,
    title: "Lesson recordings",
    description: "Record and share lessons with students for revision anytime.",
  },
] as const;

export function TutorBusinessPlatformSection() {
  return (
    <section id="tutor-features" className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why tutors use TutorSeekers"
          title={
            <>
              Everything you need to{" "}
              <span className="text-brand-teal">
                run your tutoring business
              </span>
            </>
          }
          description="Attract more students, deliver lessons, manage your workflow, and grow your income - all with zero commission on live lessons."
        />

        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {tutorBusinessBenefits.map((item) => {
            const Icon = item.icon;

            return (
              <Card
                key={item.title}
                className="h-full shadow-[0_10px_30px_rgba(0,0,0,0.05)]"
              >
                <CardContent className="p-6">
                  <span
                    className={`flex size-12 items-center justify-center rounded-xl ${item.className}`}
                  >
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl border bg-white p-6 shadow-[0_10px_30px_rgba(0,0,0,0.05)] sm:p-8">
          <h3 className="text-center text-2xl font-semibold text-foreground">
            How it works
          </h3>
          <div className="mt-8 grid gap-8 md:grid-cols-4">
            {tutorBusinessSteps.map((step, index) => {
              const Icon = step.icon;

              return (
                <div key={step.title} className="relative text-center">
                  {index < tutorBusinessSteps.length - 1 ? (
                    <div className="absolute top-8 left-1/2 hidden h-px w-full bg-[#C8D6E2] md:block" />
                  ) : null}
                  <span className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-muted text-primary">
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                  <span className="relative mx-auto -mt-2 flex size-6 items-center justify-center rounded-full bg-brand-teal text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <h4 className="mt-3 text-sm font-semibold text-foreground">
                    {step.title}
                  </h4>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-12">
          <h3 className="text-center text-2xl font-semibold text-foreground">
            Tools included
          </h3>
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tutorBusinessTools.map((tool) => {
              const Icon = tool.icon;

              return (
                <Card
                  key={tool.title}
                  className="h-full shadow-[0_10px_30px_rgba(0,0,0,0.05)]"
                >
                  <CardContent className="flex gap-4 p-6">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-teal/10 text-brand-teal">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="text-base font-semibold text-foreground">
                        {tool.title}
                      </h4>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {tool.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
