import {
  CheckCircle2,
  PoundSterling,
  ShieldCheck,
  Users,
  Video,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function TutorEarnBeyondSection() {
  return (
    <section className="border-b bg-primary py-16 sm:py-20">
      <div className="relative mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.78fr)] lg:items-center">
          <div>
            <p className="text-sm font-semibold tracking-[0.25em] text-brand-teal uppercase">
              Earn beyond live lessons
            </p>
            <h2 className="mt-5 max-w-3xl text-4xl leading-tight font-semibold text-balance text-primary-foreground sm:text-5xl">
              Create courses and video lessons.{" "}
              <span className="text-brand-teal">Earn</span> beyond your hourly
              rate.
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-primary-foreground/85">
              Turn your expertise into scalable income. Create once, and earn as
              students learn.
            </p>

            <ul className="mt-8 space-y-5">
              {[
                {
                  title:
                    "Record and upload structured courses or video lessons",
                  description:
                    "Share your knowledge in a format that works for you.",
                },
                {
                  title: "Sell to your students or a wider audience",
                  description:
                    "Choose to keep your content private or publish to reach more learners.",
                },
                {
                  title:
                    "Build income that continues even when you're not teaching",
                  description:
                    "Create once and earn repeatedly, on your own terms.",
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-4">
                  <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-brand-teal text-brand-teal">
                    <CheckCircle2 className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-base font-semibold text-primary-foreground">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-primary-foreground/75">
                      {item.description}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <Card className="shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
            <CardContent className="p-8">
              <div className="flex items-start gap-5">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-teal/10 text-brand-teal">
                  <PoundSterling className="size-9" aria-hidden="true" />
                </span>
                <h3 className="text-2xl leading-8 font-semibold text-foreground">
                  A new way to earn with your expertise
                </h3>
              </div>
              <div className="my-7 h-px bg-border" />
              <p className="text-base leading-7 text-muted-foreground">
                TutorSeekers takes a small commission on course and video sales.
              </p>
              <p className="mt-4 text-base leading-7 font-semibold text-brand-teal">
                No commission is taken on your live lessons.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-12 shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
          <CardContent className="grid gap-6 p-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Video,
                title: "Flexible formats",
                description: "Create structured courses or standalone videos.",
              },
              {
                icon: Users,
                title: "Private or public",
                description: "Sell to your students or a global audience.",
              },
              {
                icon: PoundSterling,
                title: "Scalable income",
                description: "Create once and earn over and over again.",
              },
              {
                icon: ShieldCheck,
                title: "You're in control",
                description: "Set your prices, manage access, and track sales.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="flex gap-4 lg:border-r lg:pr-6 lg:last:border-r-0"
                >
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-teal/10 text-brand-teal">
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
