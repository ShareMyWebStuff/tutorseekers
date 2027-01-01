import { SectionHeading } from "@/components/landing/section-heading";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { tutorFaqCopy } from "@/lib/landing/tutor-copy";

export function TutorFaqSection() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tutorFaqCopy.eyebrow}
          title={tutorFaqCopy.title}
          description={tutorFaqCopy.description}
        />
        <Card className="mt-10 border-primary/10 shadow-sm">
          <CardContent className="p-6">
            <Accordion>
              {tutorFaqCopy.items.map((item) => (
                <AccordionItem
                  key={item.question}
                  className="border-primary/10"
                >
                  <AccordionTrigger className="text-base font-semibold">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="leading-7 text-muted-foreground">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
