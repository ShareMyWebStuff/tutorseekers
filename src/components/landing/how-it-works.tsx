import { CalendarCheck2, MessageSquareMore, Search } from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { homeHowItWorksCopy } from "@/lib/landing/copy";

const stepIcons = [Search, MessageSquareMore, CalendarCheck2] as const;
const stepPillClasses = [
  "bg-brand-accent text-primary",
  "bg-brand-teal text-white",
  "bg-primary text-white",
] as const;
const stepIconClasses = [
  "bg-brand-accent/16 text-[#A97A00]",
  "bg-brand-teal/10 text-brand-teal",
  "bg-primary/8 text-primary",
] as const;

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={homeHowItWorksCopy.eyebrow}
          title={
            <>
              Three simple steps to{" "}
              <span className="text-brand-teal">get tutoring moving</span>
            </>
          }
          description={homeHowItWorksCopy.description}
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {homeHowItWorksCopy.steps.map((step, index) => {
            const Icon = stepIcons[index];

            return (
              <Card
                key={step.title}
                className="h-full bg-white text-foreground shadow-[0_24px_60px_-30px_rgba(11,42,58,0.25)]"
              >
                <CardHeader className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`inline-flex size-10 items-center justify-center rounded-full text-sm font-semibold ${stepPillClasses[index]}`}
                    >
                      {index + 1}
                    </span>
                    <span
                      className={`flex size-12 items-center justify-center rounded-2xl ${stepIconClasses[index]}`}
                    >
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                  </div>
                  <CardTitle className="text-xl leading-8 text-foreground">
                    {step.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-sm leading-7 text-muted-foreground">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
