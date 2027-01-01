"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import { EmptyState } from "@/components/profile/cards";
import { useListEditor } from "@/components/profile/use-list-editor";
import { StepTextField } from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import {
  showDate,
  timeOffSchema,
  type TimeOff,
  type TimeOffInput,
} from "@/lib/availability";

/** Someone's holidays and illness, which cannot be booked over. */
export function TimeOffEditor({
  timeOff,
  today,
  isTutor,
}: {
  timeOff: TimeOff[];
  today: string;
  isTutor: boolean;
}) {
  const { change, result, isBusy } = useListEditor("");
  const { register, handleSubmit, reset, formState } = useForm<TimeOffInput>({
    resolver: zodResolver(timeOffSchema),
    defaultValues: {
      startDate: today,
      startTime: "09:00",
      endDate: today,
      endTime: "17:00",
      note: "",
    },
  });
  const field = (name: keyof TimeOffInput, label: string) => ({
    id: name,
    label,
    error: formState.errors[name]?.message,
    ...register(name),
  });

  return (
    <>
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">Blocked times</h2>
          <p className="text-sm text-brand-slate">
            Block periods when you are away, ill, or otherwise unavailable, in
            UK time.
            {isTutor
              ? " Matching times stay on your availability, but show in red so people can see you are unavailable."
              : null}
          </p>
        </div>
        <form
          noValidate
          className="grid items-start gap-4 rounded-xl border bg-[#f8fafc] p-4 sm:grid-cols-2"
          onSubmit={handleSubmit(async (input) => {
            if (await change("time-off", input, "Blocked time added.")) {
              reset();
            }
          })}
        >
          <StepTextField
            type="date"
            min={today}
            {...field("startDate", "First day")}
          />
          <StepTextField type="time" {...field("startTime", "From")} />
          <StepTextField
            type="date"
            min={today}
            {...field("endDate", "Last day")}
          />
          <StepTextField type="time" {...field("endTime", "Until")} />
          <div className="sm:col-span-2">
            <StepTextField
              placeholder="For example, holiday"
              {...field("note", "Note (optional)")}
            />
          </div>
          <p className="flex items-start gap-2 text-sm text-brand-slate sm:col-span-2">
            <LockKeyhole
              className="mt-0.5 size-4 shrink-0 text-brand-teal-dark"
              aria-hidden="true"
            />
            Only you can see your notes.
          </p>
          <div>
            <Button type="submit" disabled={isBusy}>
              <Plus aria-hidden="true" />
              {isBusy ? "Saving…" : "Add blocked time"}
            </Button>
          </div>
        </form>
        {result ? (
          <FormMessage kind={result.kind}>{result.text}</FormMessage>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your blocked times</h2>
        {timeOff.length === 0 ? (
          <EmptyState>No blocked times added yet.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {timeOff.map((off) => {
              const when =
                off.startDate === off.endDate
                  ? `${showDate(off.startDate)}, ${off.startTime} - ${off.endTime}`
                  : `${showDate(off.startDate)}, ${off.startTime} - ${showDate(off.endDate)}, ${off.endTime}`;
              return (
                <li
                  key={off.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium">{when}</p>
                    {off.note ? (
                      <p className="wrap-anywhere text-brand-slate">
                        {off.note}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    aria-label={`Delete ${when}`}
                    disabled={isBusy}
                    onClick={() =>
                      change(
                        "time-off/remove",
                        { id: off.id },
                        "Blocked time removed.",
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
