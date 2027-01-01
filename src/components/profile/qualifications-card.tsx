"use client";

import { GraduationCap, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FormMessage } from "@/components/form/form-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OwnQualification } from "@/lib/profile/qualifications";
import { EmptyState, ReviewNote, SectionCard, StatusBadge } from "./cards";
import { ProfileTable } from "./profile-table";
import { useListEditor } from "./use-list-editor";

const actionStyle =
  "inline-flex items-center gap-2 py-1 font-semibold text-brand-teal-dark hover:underline disabled:opacity-50";

/** A tutor's own qualifications, with their certificates waiting or checked. */
export function QualificationsCard({
  qualifications,
  qualificationsHref,
}: {
  qualifications: OwnQualification[];
  /** Ends before the part that says which one. */
  qualificationsHref: string;
}) {
  const [deleting, setDeleting] = useState<OwnQualification | null>(null);
  const { change, result, isBusy } = useListEditor(qualificationsHref);

  return (
    <SectionCard
      title="Qualifications"
      icon={GraduationCap}
      action={{ label: "Add", href: `${qualificationsHref}/add` }}
    >
      <div className="space-y-4">
        {result ? (
          <FormMessage kind={result.kind}>{result.text}</FormMessage>
        ) : null}
        {qualifications.length > 0 ? (
          <ProfileTable
            columns={["Qualification", "Results", "Verified", "Actions"]}
            rows={qualifications.map((qualification) => {
              const { id, institute, level, year, name, subjects } =
                qualification;
              const title = `${name || level} (${institute}, ${year})`;
              return {
                key: id,
                cells: [
                  <div key="what" className="space-y-1">
                    <p>{institute}</p>
                    {name ? <p className="font-medium">{name}</p> : null}
                    <p className="font-normal text-brand-slate">
                      {level} · {year}
                    </p>
                    {qualification.note ? (
                      <div className="pt-1 text-left font-normal">
                        <ReviewNote
                          id={`note-${id}`}
                          note={qualification.note}
                        />
                      </div>
                    ) : null}
                  </div>,
                  <ul key="results" className="space-y-1">
                    {subjects.map(({ subject, grade }, index) => (
                      <li key={index}>
                        {subject}: {grade}
                      </li>
                    ))}
                  </ul>,
                  qualification.status === "verified" ? (
                    <Badge
                      key="status"
                      className="bg-brand-teal-soft text-brand-teal-dark hover:bg-brand-teal-soft"
                    >
                      Verified
                    </Badge>
                  ) : (
                    <StatusBadge key="status" status={qualification.status} />
                  ),
                  <div
                    key="actions"
                    className="flex gap-4 md:flex-col md:items-start md:gap-1"
                  >
                    <Link
                      href={`${qualificationsHref}/${id}`}
                      aria-label={`Edit ${title}`}
                      className={actionStyle}
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      aria-label={`Delete ${title}`}
                      disabled={isBusy}
                      onClick={() => setDeleting(qualification)}
                      className={actionStyle}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Delete
                    </button>
                  </div>,
                ],
              };
            })}
          />
        ) : (
          <EmptyState>No qualifications entered.</EmptyState>
        )}
      </div>
      <Dialog
        open={deleting !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Delete qualification</DialogTitle>
          <DialogDescription>
            This deletes the qualification, its subjects and its certificate. It
            cannot be undone.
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
                  "qualifications/remove",
                  { id: deleting.id },
                  "Qualification deleted.",
                );
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
