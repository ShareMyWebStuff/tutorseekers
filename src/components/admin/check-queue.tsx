"use client";

import { Check, ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FormMessage } from "@/components/form/form-message";
import { EmptyState } from "@/components/profile/cards";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  NOTE_MAX,
  type CheckItem,
  type CheckName,
  type Decision,
} from "@/lib/admin/check-types";
import { sendDecision } from "@/lib/profile/client";

/** Everything waiting, one at a time. The list comes from the server. */
export function CheckQueue({
  check,
  items,
}: {
  check: CheckName;
  items: CheckItem[];
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState(0);
  const [result, setResult] = useState<{
    kind: "error" | "success";
    text: string;
  } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const isBusy = isSending || isRefreshing;
  // The list gets shorter as they are dealt with.
  const index = Math.min(chosen, items.length - 1);
  const item = items[index];

  const goTo = (next: number) => {
    setResult(null);
    setChosen(next);
  };

  async function decide(isApproved: boolean, notes: Decision["notes"]) {
    setResult(null);
    setIsSending(true);
    const { id, version } = item;
    const problem = await sendDecision({
      check,
      id,
      version,
      isApproved,
      notes,
    });
    setIsSending(false);
    setResult(
      problem
        ? { kind: "error", text: problem }
        : {
            kind: "success",
            text: isApproved ? "Approved." : "Sent back with your note.",
          },
    );
    startRefresh(() => router.refresh());
  }

  return (
    <div className="space-y-6">
      {result ? (
        <FormMessage kind={result.kind}>{result.text}</FormMessage>
      ) : null}
      {item ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              {index + 1} of {items.length}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={isBusy || index === 0}
                onClick={() => goTo(index - 1)}
              >
                <ChevronLeft aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={isBusy || index === items.length - 1}
                onClick={() => goTo(index + 1)}
              >
                Next
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
          <Review
            // Starts again with empty notes for each one.
            key={`${item.id} ${item.version}`}
            item={item}
            isBusy={isBusy}
            onDecide={decide}
          />
        </>
      ) : (
        <EmptyState>There is nothing waiting to be checked.</EmptyState>
      )}
    </div>
  );
}

function Review({
  item: { person, facts, words, files },
  isBusy,
  onDecide,
}: {
  item: CheckItem;
  isBusy: boolean;
  onDecide: (isApproved: boolean, notes: Decision["notes"]) => void;
}) {
  const [notes, setNotes] = useState<Decision["notes"]>({});
  const hasNote = Object.values(notes).some((note) => note?.trim());
  const noteBox = (field: keyof Decision["notes"], label: string) => (
    <div className="space-y-2">
      <Label htmlFor={`note-${field}`}>{label}</Label>
      <Textarea
        id={`note-${field}`}
        rows={3}
        maxLength={NOTE_MAX}
        value={notes[field] ?? ""}
        onChange={(event) =>
          setNotes({ ...notes, [field]: event.target.value })
        }
      />
    </div>
  );
  return (
    <div className="space-y-6">
      <dl className="grid gap-4 rounded-xl border bg-[#f8fafc] p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "Preferred name", value: person.preferredName },
          { label: "Full name", value: person.fullName ?? "Not given" },
          ...facts,
        ].map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="font-semibold">{label}</dt>
            <dd className="wrap-anywhere text-brand-slate">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm">
        <Link
          href={person.href}
          className="font-semibold text-brand-teal-dark underline underline-offset-4 hover:no-underline"
        >
          See their public profile
        </Link>
      </p>

      {files.length > 0 ? (
        <ul className="grid gap-4 md:has-[li+li]:grid-cols-2">
          {files.map(({ url, type }, index) => (
            <li key={url} className="min-w-0">
              {type === "picture" ? (
                <a href={url} target="_blank" className="block">
                  {/* Not next/image, as these are private. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`File ${index + 1}, opens full size`}
                    className="max-h-[60vh] w-full rounded-lg border bg-card object-contain"
                  />
                </a>
              ) : type === "video" ? (
                <video
                  src={url}
                  controls
                  playsInline
                  className="max-h-[60vh] w-full rounded-lg bg-black"
                />
              ) : (
                <a
                  href={url}
                  className="flex items-center justify-center gap-3 rounded-lg border border-dashed p-6 font-semibold text-brand-teal-dark underline underline-offset-4 hover:no-underline"
                >
                  <FileText className="size-5 shrink-0" aria-hidden="true" />
                  Download file {index + 1} (PDF)
                </a>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {words.map(({ field, label, text, before }) => (
        <section
          key={field}
          className="space-y-3 rounded-xl border bg-[#f8fafc] p-4 text-sm"
        >
          <h2 className="text-base font-semibold">{label}</h2>
          <p className="leading-6 wrap-anywhere whitespace-pre-wrap">
            {text || "Left empty."}
          </p>
          {before === text ? (
            <p className="text-brand-slate">This has not changed.</p>
          ) : before ? (
            <details>
              <summary className="cursor-pointer font-semibold text-brand-teal-dark">
                What others see now
              </summary>
              <p className="mt-2 leading-6 wrap-anywhere whitespace-pre-wrap text-brand-slate">
                {before}
              </p>
            </details>
          ) : null}
          {words.length > 1
            ? noteBox(field, `What needs to change in "${label}"?`)
            : null}
        </section>
      ))}
      {words.length > 1 ? null : noteBox("note", "What needs to change?")}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <p className="text-sm text-brand-slate sm:mr-auto">
          {hasNote
            ? "Clear your note to approve this instead."
            : "To send this back, first say what needs to change."}
        </p>
        <Button
          variant="destructive"
          disabled={isBusy || !hasNote}
          onClick={() => onDecide(false, notes)}
        >
          <X aria-hidden="true" />
          Send back
        </Button>
        <Button disabled={isBusy || hasNote} onClick={() => onDecide(true, {})}>
          <Check aria-hidden="true" />
          Approve
        </Button>
      </div>
    </div>
  );
}
