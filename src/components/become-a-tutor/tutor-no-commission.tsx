import { CreditCard, Landmark, ShieldCheck } from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import { Card, CardContent } from "@/components/ui/card";

const stripeTrustItems = [
  {
    icon: CreditCard,
    title: "Powered by Stripe",
    description: "Secure, trusted payments",
  },
  {
    icon: ShieldCheck,
    title: "Your students pay",
    description: "securely online",
  },
  {
    icon: Landmark,
    title: "You get paid directly",
    description: "to your bank",
  },
] as const;

export function TutorNoCommissionSection() {
  return (
    <section className="border-b bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="You keep what you earn"
          title={
            <>
              <span className="text-brand-teal">No commission.</span> More money
              in your pocket.
            </>
          }
          description="Most tutoring platforms take a cut. We don’t."
        />

        <div className="mx-auto mt-10 grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_260px] lg:items-center">
          <Card className="relative h-full shadow-[0_16px_40px_rgba(11,42,58,0.08)]">
            <CardContent className="p-6">
              <p className="text-sm font-semibold text-foreground">
                Other platforms
              </p>
              <p className="mt-1 text-xs font-medium text-brand-orange">
                Typical 20-40% commission
              </p>

              <div className="mt-7 space-y-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Lesson fee</span>
                  <span className="font-semibold text-foreground">£50.00</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    Platform commission (30%)
                  </span>
                  <span className="font-semibold text-brand-orange">
                    - £15.00
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Stripe fees</span>
                  <span className="font-semibold text-foreground">£0.00</span>
                </div>
                <div className="rounded-xl bg-[#FFF0E8] px-4 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-semibold text-brand-orange">
                      You receive
                    </span>
                    <span className="text-xl font-semibold text-brand-orange">
                      £35.00
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="relative">
            <span className="absolute top-1/2 -left-9 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground uppercase shadow-sm lg:flex">
              vs
            </span>
            <Card className="h-full shadow-[0_16px_40px_rgba(11,42,58,0.08)]">
              <CardContent className="p-6">
                <p className="text-sm font-semibold text-foreground">
                  With TutorSeekers
                </p>
                <p className="mt-1 text-xs font-medium text-brand-teal">
                  0% commission
                </p>

                <div className="mt-7 space-y-5 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Lesson fee</span>
                    <span className="font-semibold text-foreground">
                      £50.00
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Platform fee</span>
                    <span className="font-semibold text-foreground">£0.00</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">
                      Stripe fees (approx. 1.5-3%)
                    </span>
                    <span className="font-semibold text-brand-teal">
                      - £0.90
                    </span>
                  </div>
                  <div className="rounded-xl bg-brand-teal-soft px-4 py-4">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-semibold text-brand-teal">
                        You receive
                      </span>
                      <span className="text-xl font-semibold text-brand-teal">
                        £49.10+
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-5 lg:border-l lg:pl-8">
            <div className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-[0_10px_30px_rgba(11,42,58,0.06)]">
              <span className="text-lg font-bold text-[#635BFF]">stripe</span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Powered by Stripe
                </p>
                <p className="text-xs text-muted-foreground">
                  Secure, trusted payments
                </p>
              </div>
            </div>

            {stripeTrustItems.slice(1).map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="flex items-center gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-8 text-center text-xs leading-6 text-muted-foreground">
          Only standard Stripe processing fees apply, typically around 1.5-3%.
          That’s it.
        </p>
      </div>
    </section>
  );
}
