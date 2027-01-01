"use client";

import {
  CalendarDays,
  Clock,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { FormMessage } from "@/components/form/form-message";
import { EmptyState } from "@/components/profile/cards";
import { useListEditor } from "@/components/profile/use-list-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Availability } from "@/lib/availability";
import { cn } from "@/lib/utils";
import { AvailabilityForm } from "./availability-form";
import { bookingModeWords, dateRange, dayNames, describe } from "./words";

/** A tutor's one-off and repeating availability. */
export function AvailabilityEditor({
  availability,
  today,
}: {
  availability: Availability[];
  today: string;
}) {
  const { change, result, clearResult, isBusy } = useListEditor("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  /** Kept while the dialog fades out. A new `key` starts the form afresh. */
  const [form, setForm] = useState<{ key: number; item?: Availability }>({
    key: 0,
  });
  const [deleting, setDeleting] = useState<Availability | null>(null);

  function openForm(item?: Availability) {
    clearResult();
    setForm(({ key }) => ({ key: key + 1, item }));
    setIsFormOpen(true);
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">Your availability</h2>
          <p className="text-sm text-brand-slate">
            Manage one-off and repeating availability in one place.
          </p>
        </div>
        <Button disabled={isBusy} onClick={() => openForm()}>
          <Plus aria-hidden="true" />
          Add Availability
        </Button>
      </div>

      {result && !isFormOpen ? (
        <FormMessage kind={result.kind}>{result.text}</FormMessage>
      ) : null}

      {availability.length === 0 ? (
        <EmptyState>
          No availability yet. Start by adding the times learners can see on
          your profile.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {availability.map((item) => (
            <Item
              key={item.id}
              item={item}
              today={today}
              isBusy={isBusy}
              onEdit={() => openForm(item)}
              onDelete={() => setDeleting(item)}
            />
          ))}
        </ul>
      )}

      <p className="flex items-start gap-3 rounded-xl border border-brand-teal-line bg-brand-teal-soft px-4 py-3 text-sm font-medium">
        <Info
          className="mt-0.5 size-5 shrink-0 text-brand-teal-dark"
          aria-hidden="true"
        />
        Tip: Keep your availability up to date so students can find and book the
        best times with you.
      </p>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-3xl">
          <AvailabilityForm
            key={form.key}
            item={form.item}
            today={today}
            isBusy={isBusy}
            problem={result?.kind === "error" ? result.text : null}
            onCancel={() => setIsFormOpen(false)}
            onSave={async (input) => {
              const isSaved = await change(
                "availability",
                input,
                input.id ? "Availability updated." : "Availability added.",
              );
              if (isSaved) setIsFormOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Delete availability</DialogTitle>
          <DialogDescription>
            Do you want to delete this availability?
          </DialogDescription>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                setDeleting(null);
                void change(
                  "availability/remove",
                  { id: deleting.id },
                  "Availability deleted.",
                );
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Item({
  item,
  today,
  isBusy,
  onEdit,
  onDelete,
}: {
  item: Availability;
  today: string;
  isBusy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const mode = bookingModeWords[item.bookingMode];
  const Icon = item.weekdays ? RefreshCw : CalendarDays;
  const lines = [
    ...(item.weekdays
      ? [{ icon: RefreshCw, text: `Every ${dayNames(item.weekdays)}` }]
      : []),
    { icon: CalendarDays, text: dateRange(item) },
    { icon: Clock, text: `${item.startTime} - ${item.endTime}` },
    { icon: UserRound, text: mode.line },
  ];
  return (
    <li className="flex flex-col gap-4 rounded-2xl border p-4 shadow-sm md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 gap-4">
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-2xl",
            item.weekdays
              ? "bg-[#e7f3ff] text-[#2477b8]"
              : "bg-[#dff6ef] text-brand-teal-dark",
          )}
        >
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">
              {item.weekdays
                ? "Repeating availability"
                : "One-off availability"}
            </h3>
            <Badge
              className={
                item.bookingMode === "direct"
                  ? "border-brand-teal-line bg-brand-teal-soft text-brand-teal-dark hover:bg-brand-teal-soft"
                  : "border-[#b8d8f4] bg-[#e7f3ff] text-[#1b5f96] hover:bg-[#e7f3ff]"
              }
            >
              {mode.badge}
            </Badge>
            {item.endDate && item.endDate < today ? (
              <Badge className="bg-muted text-brand-slate hover:bg-muted">
                Ended
              </Badge>
            ) : null}
          </div>
          <ul className="space-y-1 text-sm text-brand-slate">
            {lines.map(({ icon: LineIcon, text }) => (
              <li key={text} className="flex items-start gap-2">
                <LineIcon
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          variant="outline"
          className="text-brand-teal-dark"
          aria-label={`Edit ${describe(item)}`}
          disabled={isBusy}
          onClick={onEdit}
        >
          <Pencil aria-hidden="true" />
          Edit
        </Button>
        <Button
          variant="outline"
          className="border-destructive/40 text-destructive"
          aria-label={`Delete ${describe(item)}`}
          disabled={isBusy}
          onClick={onDelete}
        >
          <Trash2 aria-hidden="true" />
          Delete
        </Button>
      </div>
    </li>
  );
}
