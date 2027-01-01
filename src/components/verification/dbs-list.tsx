"use client";

import { Check, FileText, Lock, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FormMessage } from "@/components/form/form-message";
import {
  CardHeading,
  EmptyState,
  ReviewNote,
} from "@/components/profile/cards";
import { useListEditor } from "@/components/profile/use-list-editor";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { showDate } from "@/lib/availability";
import { dbsRules } from "@/lib/files/rules";
import type { OwnDbs } from "@/lib/profile/dbs";
import { DBS_MONTHS } from "@/lib/profile/schema";
import { DbsBadge } from "./dbs-badge";

const needs = [
  `A DBS certificate issued in the last ${DBS_MONTHS} months`,
  "A clear picture or PDF of every page",
  "Your DBS number and issue date",
];

/** A tutor's own DBS certificates, the latest first. */
export function DbsList({
  certificates,
  addHref,
}: {
  certificates: OwnDbs[];
  addHref: string;
}) {
  const { change, result, isBusy } = useListEditor(addHref);
  const [deleting, setDeleting] = useState<OwnDbs | null>(null);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-5">
          <CardHeading icon={FileText}>What you need</CardHeading>
          <ul className="mt-3 space-y-2 text-sm">
            {needs.map((need) => (
              <li key={need} className="flex gap-3">
                <Check
                  className="mt-0.5 size-4 shrink-0 text-brand-teal-dark"
                  aria-hidden="true"
                />
                {need}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-[#d9d3f7] bg-[#f1eeff] p-5">
          <CardHeading icon={Lock}>Your data is secure</CardHeading>
          <p className="mt-3 text-sm leading-6">
            Only you and our team can open your certificate, and we only use it
            to check your DBS status. Families just see whether your DBS is
            verified. You can delete it here at any time.
          </p>
        </section>
      </div>
      {result ? (
        <FormMessage kind={result.kind}>{result.text}</FormMessage>
      ) : null}
      {certificates.length === 0 ? (
        <EmptyState>No DBS certificate uploaded.</EmptyState>
      ) : (
        <ul className="space-y-4">
          {certificates.map((certificate) => {
            const { id, number, issuedOn, validUntil, note, files } =
              certificate;
            return (
              <li key={id} className="space-y-4 rounded-xl border p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-semibold">DBS number {number}</h2>
                  <DbsBadge status={certificate.status} />
                </div>
                <p className="text-sm text-brand-slate">
                  Issued {showDate(issuedOn)}. Valid until{" "}
                  {showDate(validUntil)}.
                </p>
                {note ? <ReviewNote id={`note-${id}`} note={note} /> : null}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  {files.map(({ url, isPicture }, index) => (
                    <a
                      key={url}
                      href={url}
                      target={isPicture ? "_blank" : undefined}
                      aria-label={`${isPicture ? "Open" : "Download"} page ${index + 1} of ${number}`}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-brand-teal-dark underline underline-offset-4 hover:no-underline"
                    >
                      <FileText className="size-4" aria-hidden="true" />
                      {isPicture ? "Open" : "Download"} page {index + 1}
                    </a>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-auto text-brand-teal-dark"
                    disabled={isBusy}
                    aria-label={`Delete DBS number ${number}`}
                    onClick={() => setDeleting(certificate)}
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {certificates.length < dbsRules.limit ? (
        <Link href={addHref} className={buttonVariants()}>
          <Plus aria-hidden="true" />
          Add new DBS certificate
        </Link>
      ) : (
        <p className="text-sm text-brand-slate">
          You can have up to {dbsRules.limit}. Delete one to add another.
        </p>
      )}
      <Dialog
        open={deleting !== null}
        onOpenChange={(isOpen) => isOpen || setDeleting(null)}
      >
        <DialogContent>
          <DialogTitle>Delete this DBS certificate?</DialogTitle>
          <DialogDescription>
            {deleting?.status === "verified"
              ? "Your profile will stop saying that your DBS is verified, unless you have another. "
              : null}
            You cannot undo this.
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
                  "dbs/remove",
                  { id: deleting.id },
                  "DBS certificate deleted.",
                );
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
