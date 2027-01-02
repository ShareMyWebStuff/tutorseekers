import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { homeCtaBandCopy } from "@/lib/landing/copy";
import { primaryCtaClass } from "@/lib/landing/cta-styles";
import { TUTOR_SEARCH_PATH } from "@/lib/search/criteria";
import { cn } from "@/lib/utils";

export function CtaBandSection() {
  return (
    <section className="bg-background pb-16 sm:pb-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <Card className="bg-primary text-primary-foreground shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
          <CardContent className="flex flex-col gap-6 p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <h2 className="text-3xl font-semibold text-balance">
                {homeCtaBandCopy.title}
              </h2>
              <p className="mt-3 text-base leading-7 text-primary-foreground/85">
                {homeCtaBandCopy.description}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <Link
                href={TUTOR_SEARCH_PATH}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-w-[13rem]",
                  primaryCtaClass,
                )}
              >
                {homeCtaBandCopy.cta}
              </Link>
              <p className="text-sm leading-6 text-primary-foreground/78">
                {homeCtaBandCopy.supportingNote}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
