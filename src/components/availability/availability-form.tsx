"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { FormMessage } from "@/components/form/form-message";
import { StepTextField } from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  addDays,
  availabilitySchema,
  bookingModes,
  weekdays,
  type Availability,
  type AvailabilityInput,
} from "@/lib/availability";
import { cn } from "@/lib/utils";
import { bookingModeWords, dateRange, dayNames } from "./words";

type Field = keyof AvailabilityInput;
type Errors = Partial<Record<Field, string>>;

/** Each step's question, and the fields that must be right to leave it. */
const steps = {
  kind: {
    question: "What kind of availability would you like to add?",
    fields: [],
  },
  dates: {
    question: "When are you available?",
    fields: ["startDate", "endDate", "startTime", "endTime"],
  },
  days: { question: "Which days should this repeat on?", fields: ["weekdays"] },
  contact: {
    question: "How can learners contact you for this availability?",
    fields: ["bookingMode"],
  },
} satisfies Record<string, { question: string; fields: Field[] }>;

/** What goes inside the dialog, one step at a time. */
export function AvailabilityForm({
  item,
  today,
  isBusy,
  problem,
  onCancel,
  onSave,
}: {
  item?: Availability;
  today: string;
  isBusy: boolean;
  /** Why it could not be saved. */
  problem: string | null;
  onCancel: () => void;
  onSave: (input: AvailabilityInput) => void;
}) {
  const tomorrow = addDays(today, 1);
  const [step, setStep] = useState<keyof typeof steps>("kind");
  const [hasMoved, setHasMoved] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [isRepeating, setIsRepeating] = useState(Boolean(item?.weekdays));
  const [hasEnd, setHasEnd] = useState(!item || item.endDate !== null);
  const [startDate, setStartDate] = useState(item?.startDate ?? tomorrow);
  const [endDate, setEndDate] = useState(
    item?.endDate ?? item?.startDate ?? tomorrow,
  );
  const [startTime, setStartTime] = useState(item?.startTime ?? "09:00");
  const [endTime, setEndTime] = useState(item?.endTime ?? "10:00");
  const [days, setDays] = useState(item?.weekdays ?? []);
  const [bookingMode, setBookingMode] = useState(item?.bookingMode ?? "direct");

  const input: AvailabilityInput = {
    ...(item ? { id: item.id } : {}),
    startDate,
    endDate: isRepeating && !hasEnd ? null : endDate,
    weekdays: isRepeating ? days : null,
    startTime,
    endTime,
    bookingMode,
  };
  const order: (keyof typeof steps)[] = isRepeating
    ? ["kind", "dates", "days", "contact"]
    : ["kind", "dates", "contact"];
  const index = order.indexOf(step);
  const isLast = index === order.length - 1;

  function goTo(next: keyof typeof steps) {
    setErrors({});
    setStep(next);
    setHasMoved(true);
  }

  function carryOn() {
    const wrong: Errors = {};
    for (const { path, message } of availabilitySchema.safeParse(input).error
      ?.issues ?? []) {
      wrong[path[0] as Field] ??= message;
    }
    const fields: Field[] = steps[step].fields;
    if (fields.some((field) => wrong[field])) setErrors(wrong);
    else if (isLast) onSave(input);
    else goTo(order[index + 1]);
  }

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isBusy) carryOn();
      }}
    >
      <div className="space-y-2 pr-2">
        <DialogTitle>
          {item ? "Edit Availability" : "Add Availability"}
        </DialogTitle>
        <DialogDescription>
          Build a one-off or repeat availability pattern, then choose how
          learners can get in touch about it.
        </DialogDescription>
      </div>
      <div className="space-y-3">
        <div aria-hidden="true" className="flex gap-2">
          {order.map((each, position) => (
            <span
              key={each}
              className={cn(
                "h-2 flex-1 rounded-full",
                position <= index ? "bg-brand-teal-dark" : "bg-muted",
              )}
            />
          ))}
        </div>
        <p className="text-xs font-semibold tracking-wider text-brand-slate uppercase">
          Step {index + 1} of {order.length}
        </p>
        <Question key={step} shouldFocus={hasMoved}>
          {steps[step].question}
        </Question>
      </div>

      {step === "kind" ? (
        <Cards
          label={steps.kind.question}
          value={isRepeating ? "repeat" : "once"}
          onChange={(value) => setIsRepeating(value === "repeat")}
          options={[
            {
              value: "once",
              label: "One off availability",
              help: "Open up a date range for extra availability without creating a repeating pattern.",
            },
            {
              value: "repeat",
              label: "Repeat availability",
              help: "Show the same availability on selected weekdays across a longer date range.",
            },
          ]}
        />
      ) : null}

      {step === "dates" ? (
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {isRepeating ? null : (
            <p className="text-sm text-brand-slate sm:col-span-2">
              You will be shown as available at the same time on every day from
              the start date to the end date.
            </p>
          )}
          <StepTextField
            id="startDate"
            label="Start date"
            type="date"
            min={item ? undefined : tomorrow}
            value={startDate}
            error={errors.startDate}
            onChange={({ target }) => {
              setStartDate(target.value);
              if (endDate < target.value) setEndDate(target.value);
            }}
          />
          <div className="space-y-3">
            <StepTextField
              id="endDate"
              label="End date"
              type="date"
              min={startDate}
              value={isRepeating && !hasEnd ? "" : endDate}
              disabled={isRepeating && !hasEnd}
              error={errors.endDate}
              onChange={({ target }) => setEndDate(target.value)}
            />
            {isRepeating ? (
              <Label className="font-normal">
                <Checkbox
                  checked={!hasEnd}
                  onCheckedChange={(isChecked) => setHasEnd(!isChecked)}
                />
                No end date
              </Label>
            ) : null}
          </div>
          <StepTextField
            id="startTime"
            label="Start time"
            type="time"
            value={startTime}
            error={errors.startTime}
            onChange={({ target }) => setStartTime(target.value)}
          />
          <StepTextField
            id="endTime"
            label="End time"
            type="time"
            value={endTime}
            error={errors.endTime}
            onChange={({ target }) => setEndTime(target.value)}
          />
        </div>
      ) : null}

      {step === "days" ? (
        <fieldset
          aria-describedby={errors.weekdays ? "weekdays-error" : undefined}
          className="space-y-3"
        >
          <legend className="sr-only">{steps.days.question}</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {weekdays.map(({ value, label }) => (
              <Label
                key={value}
                className="rounded-xl border p-3 font-normal has-data-checked:border-brand-teal-dark has-data-checked:bg-brand-teal-soft"
              >
                <Checkbox
                  checked={days.includes(value)}
                  onCheckedChange={(isChosen) =>
                    setDays(
                      isChosen
                        ? [...days, value]
                        : days.filter((day) => day !== value),
                    )
                  }
                />
                {label}
              </Label>
            ))}
          </div>
          {errors.weekdays ? (
            <p
              id="weekdays-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {errors.weekdays}
            </p>
          ) : null}
        </fieldset>
      ) : null}

      {step === "contact" ? (
        <>
          <Cards
            label={steps.contact.question}
            value={bookingMode}
            onChange={setBookingMode}
            options={bookingModes.map((value) => ({
              value,
              label: bookingModeWords[value].label,
              help: bookingModeWords[value].help,
            }))}
          />
          <section className="rounded-xl border bg-[#f8fafc] p-4 text-sm">
            <h4 className="font-semibold">Availability summary</h4>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
              {[
                [
                  "Type",
                  isRepeating ? "Repeat availability" : "One off availability",
                ],
                ["Dates", dateRange(input)],
                ["Time", `${startTime} - ${endTime}`],
                ...(isRepeating ? [["Days", dayNames(days)]] : []),
              ].map(([name, value]) => (
                <div key={name} className="contents">
                  <dt className="font-medium">{name}</dt>
                  <dd className="text-brand-slate">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          {problem ? <FormMessage kind="error">{problem}</FormMessage> : null}
        </>
      ) : null}

      <div className="flex flex-wrap-reverse justify-between gap-3">
        <Button variant="outline" disabled={isBusy} onClick={onCancel}>
          Cancel
        </Button>
        <div className="flex gap-3 max-sm:ml-auto">
          {index > 0 ? (
            <Button
              variant="outline"
              disabled={isBusy}
              onClick={() => goTo(order[index - 1])}
            >
              Back
            </Button>
          ) : null}
          <Button type="submit" disabled={isBusy}>
            {!isLast
              ? "Continue"
              : isBusy
                ? "Saving…"
                : item
                  ? "Save Availability"
                  : "Add Availability"}
          </Button>
        </div>
      </div>
    </form>
  );
}

/** Takes the focus after moving to a step, so screen readers read it out. */
function Question({
  shouldFocus,
  children,
}: {
  shouldFocus: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (shouldFocus) ref.current?.focus();
  }, [shouldFocus]);
  return (
    <h3 ref={ref} tabIndex={-1} className="font-semibold outline-none">
      {children}
    </h3>
  );
}

function Cards<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: { value: Value; label: string; help: string }[];
  onChange: (value: Value) => void;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={onChange}
      className="gap-3 sm:grid-cols-2"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm has-data-checked:border-brand-teal-dark has-data-checked:bg-brand-teal-soft"
        >
          <RadioGroupItem value={option.value} className="mt-0.5 bg-card" />
          <span>
            <span className="block font-semibold">{option.label}</span>
            <span className="mt-1 block text-brand-slate">{option.help}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}
