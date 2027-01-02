"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { RangeSlider } from "@/components/ui/slider";
import { weekdays } from "@/lib/availability";
import {
  experiences,
  priceRange,
  timesOfDay,
  type Base,
  type Gender,
  type TutorSearch,
} from "@/lib/search/criteria";
import { filterWords, showPrice } from "./filter-words";

const box = "rounded-xl border bg-card";

/** The panel of filters. "Apply" submits the search form it belongs to. */
export function TutorFilters({
  formId,
  draft,
  change,
  activeCount,
}: {
  formId: string;
  draft: TutorSearch;
  change: (changes: Partial<TutorSearch>) => void;
  /** How many the results already use. */
  activeCount: number;
}) {
  const [isOpen, setIsOpen] = useState(false);

  /** At least one always stays ticked. */
  const toggle = <T,>(chosen: T[], value: T, known: readonly T[]) => {
    const next = known.filter((each) =>
      each === value ? !chosen.includes(each) : chosen.includes(each),
    );
    return next.length > 0 ? next : chosen;
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="border-border text-brand-ink"
          />
        }
      >
        <SlidersHorizontal aria-hidden="true" />
        Show Filters
        {activeCount > 0 ? (
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
            {activeCount}
            <span className="sr-only"> in use</span>
          </span>
        ) : null}
      </SheetTrigger>
      <SheetContent className="w-full max-w-md bg-card text-brand-ink">
        <SheetTitle>Filters</SheetTitle>
        <p className="mt-2 text-sm text-brand-slate">
          Refine the current tutor results and apply when you are ready.
        </p>
        <Accordion multiple className="mt-6 space-y-3">
          <Filter title="Availability" value={filterWords.availability(draft)}>
            <fieldset>
              <legend className="sr-only">Days</legend>
              <div className="grid grid-cols-7 gap-1">
                {weekdays.map(({ value, label }) => (
                  <label
                    key={value}
                    className={`flex flex-col items-center gap-2 py-3 ${box}`}
                  >
                    <span className="text-xs font-semibold">
                      {label.slice(0, 3)}
                      <span className="sr-only">{label.slice(3)}</span>
                    </span>
                    <Checkbox
                      checked={draft.days.includes(value)}
                      onCheckedChange={() =>
                        change({
                          days: toggle(
                            draft.days,
                            value,
                            weekdays.map((day) => day.value),
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-4">
              <legend className="mb-2 text-xs font-semibold tracking-widest text-brand-slate uppercase">
                Time
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {timesOfDay.map(({ value, label }) => (
                  <label
                    key={value}
                    className={`flex flex-col items-center gap-2 p-3 text-center font-medium ${box}`}
                  >
                    <Checkbox
                      checked={draft.times.includes(value)}
                      onCheckedChange={() =>
                        change({
                          times: toggle(
                            draft.times,
                            value,
                            timesOfDay.map((time) => time.value),
                          ),
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </Filter>

          <Filter title="Price" value={filterWords.price(draft)}>
            <p className="text-xs text-brand-slate">
              Choose the hourly rate you want to pay.
            </p>
            <RangeSlider
              value={[draft.minPrice, draft.maxPrice]}
              onValueChange={([minPrice, maxPrice]) =>
                change({ minPrice, maxPrice })
              }
              {...priceRange}
              labels={["Lowest price", "Highest price"]}
              format={showPrice}
            />
            <p
              className="flex justify-between text-xs text-brand-slate"
              aria-hidden="true"
            >
              <span>{showPrice(priceRange.min)}</span>
              <span>{showPrice(priceRange.max)}</span>
            </p>
          </Filter>

          <Filter title="Gender" value={filterWords.gender(draft)}>
            <Choices<Gender>
              label="Gender"
              value={draft.gender}
              onChange={(gender) => change({ gender })}
              options={[
                { value: null, label: "Both" },
                { value: "female", label: "Female" },
                { value: "male", label: "Male" },
              ]}
            />
          </Filter>

          <Filter
            title="Tuition Experience"
            value={filterWords.experience(draft)}
          >
            <div className="space-y-3">
              {experiences.map(({ value, label, hint }) => (
                <label key={value} className={`flex gap-3 p-3 ${box}`}>
                  <Checkbox
                    checked={draft.experience.includes(value)}
                    onCheckedChange={(isChecked) =>
                      change({
                        experience: isChecked
                          ? [...draft.experience, value]
                          : draft.experience.filter((each) => each !== value),
                      })
                    }
                  />
                  <OptionWords label={label} hint={hint} />
                </label>
              ))}
            </div>
          </Filter>

          <Filter title="International" value={filterWords.base(draft)}>
            <Choices<Base>
              label="Where the tutor lives"
              value={draft.base}
              onChange={(base) => change({ base })}
              options={[
                {
                  value: null,
                  label: "All tutors",
                  hint: "Wherever the tutor lives.",
                },
                {
                  value: "uk",
                  label: "UK based",
                  hint: "Tutors with an address in the UK.",
                },
                {
                  value: "international",
                  label: "International",
                  hint: "Tutors based outside the UK.",
                },
              ]}
            />
          </Filter>
        </Accordion>
        <Button
          type="submit"
          form={formId}
          className="mt-6 w-full"
          onClick={() => setIsOpen(false)}
        >
          Apply
        </Button>
      </SheetContent>
    </Sheet>
  );
}

function Filter({
  title,
  value,
  children,
}: {
  title: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <AccordionItem className="rounded-2xl border bg-muted/50 px-4">
      <AccordionTrigger className="font-semibold">
        {title} - {value}
      </AccordionTrigger>
      <AccordionContent>{children}</AccordionContent>
    </AccordionItem>
  );
}

function Choices<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T | null;
  onChange: (value: T | null) => void;
  options: { value: T | null; label: string; hint?: string }[];
}) {
  return (
    <RadioGroup<T | "any">
      aria-label={label}
      value={value ?? "any"}
      onValueChange={(next) => onChange(next === "any" ? null : next)}
      className="gap-3"
    >
      {options.map((option) => (
        <label key={option.label} className={`flex gap-3 p-3 ${box}`}>
          <RadioGroupItem value={option.value ?? "any"} className="mt-0.5" />
          <OptionWords label={option.label} hint={option.hint} />
        </label>
      ))}
    </RadioGroup>
  );
}

function OptionWords({ label, hint }: { label: string; hint?: string }) {
  return (
    <span>
      <span className="block font-medium">{label}</span>
      {hint ? (
        <span className="block text-xs text-brand-slate">{hint}</span>
      ) : null}
    </span>
  );
}
