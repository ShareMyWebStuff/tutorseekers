"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, HelpCircle, Info, Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import { PlaceholderLink } from "@/components/placeholder-link";
import { SubjectSearch } from "@/components/subject-search";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatRate } from "@/lib/profile/rates";
import { subjectSchema, type SubjectInput } from "@/lib/profile/schema";
import type { TaughtLevel, TaughtSubject } from "@/lib/profile/teaching";
import { levelKey, type SubjectCatalogue } from "@/lib/subjects";
import { cn } from "@/lib/utils";
import { EmptyState, panelStyle } from "./cards";
import { EditorFrame } from "./editor-frame";
import { ProfileTable } from "./profile-table";
import { useListEditor } from "./use-list-editor";

const steps = [
  ["Choose a subject", "Start typing and select a subject from the list."],
  ["Select levels", "Choose one or more levels for this subject."],
  ["Enter your rates", "Add your hourly rate for in-person and/or online."],
  ["Add to your list", "Click Add subject to save it to your profile."],
];

// Zero is no subject yet.
const blank: SubjectInput = {
  subjectId: 0,
  levels: [],
  inPersonRate: "",
  onlineRate: "",
  replaces: [],
};

/** Moves to the first field that is wrong, in the order they are shown. */
function focusProblem(errors: FieldErrors<SubjectInput>) {
  const id = errors.subjectId
    ? "subject"
    : (["levels", "inPersonRate", "onlineRate"] as const).find(
        (name) => errors[name],
      );
  if (id) document.getElementById(id)?.focus();
}

/** Levels of one subject that share their rates: a line in the list. */
type Line = {
  key: string;
  subjectId: number;
  subject: string;
  levels: TaughtLevel[];
};

const toLines = (taught: TaughtSubject[]): Line[] =>
  taught.flatMap(({ id, name, levels }) => {
    const lines = new Map<string, Line>();
    for (const level of levels) {
      const key = `${id}/${level.inPersonPence}/${level.onlinePence}`;
      const line = lines.get(key) ?? {
        key,
        subjectId: id,
        subject: name,
        levels: [],
      };
      line.levels.push(level);
      lines.set(key, line);
    }
    return [...lines.values()];
  });

const levelKeys = ({ levels }: Line) => levels.map(({ key }) => key);
const levelNames = ({ levels }: Line) =>
  levels.map(({ name }) => name).join(", ");
const toPounds = (pence: number | null) =>
  pence ? (pence / 100).toFixed(2) : "";

export function SubjectsEditor({
  taught,
  catalogue,
  profileHref,
}: {
  taught: TaughtSubject[];
  catalogue: SubjectCatalogue;
  profileHref: string;
}) {
  const [editing, setEditing] = useState<Line | null>(null);
  const [deleting, setDeleting] = useState<Line | null>(null);
  /** Changes to empty the search box. */
  const [formNumber, setFormNumber] = useState(0);
  const list = useListEditor(profileHref);
  /** Has the focus after Edit, so the form comes into view. */
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { register, handleSubmit, setValue, reset, control, formState } =
    useForm({
      resolver: zodResolver(subjectSchema),
      defaultValues: blank,
      // It does not know about the subject and levels, so see focusProblem().
      shouldFocusError: false,
    });
  const { errors, isDirty, isSubmitted } = formState;
  const [subjectId, chosenLevels] = useWatch({
    control,
    name: ["subjectId", "levels"],
  });
  const change = { shouldDirty: true, shouldValidate: isSubmitted };

  const subject = catalogue.subjects.find(({ id }) => id === subjectId) ?? null;
  const groups = catalogue.levelGroups.filter(({ code }) =>
    subject?.groupCodes.includes(code),
  );

  function startOver(values: SubjectInput, line: Line | null) {
    setEditing(line);
    reset(values);
    setFormNumber((number) => number + 1);
  }

  const save = (thenLeave: boolean) =>
    handleSubmit(async (input) => {
      const names = groups.flatMap(({ code, levels }) =>
        levels
          .filter((level) =>
            input.levels.includes(levelKey(code, level.position)),
          )
          .map((level) => level.name),
      );
      const saved = await list.change(
        "subjects",
        input,
        `${subject?.name} (${names.join(", ")}) ${editing ? "updated" : "added"} successfully.`,
      );
      if (!saved) return;
      startOver(blank, null);
      if (thenLeave) list.leave();
    }, focusProblem)();

  function edit(line: Line) {
    list.clearResult();
    startOver(
      {
        subjectId: line.subjectId,
        levels: levelKeys(line),
        inPersonRate: toPounds(line.levels[0].inPersonPence),
        onlineRate: toPounds(line.levels[0].onlinePence),
        replaces: levelKeys(line),
      },
      line,
    );
    headingRef.current?.focus();
  }

  async function remove(line: Line) {
    setDeleting(null);
    const removed = await list.change(
      "subjects/remove",
      { subjectId: line.subjectId, levels: levelKeys(line) },
      `${line.subject} (${levelNames(line)}) deleted.`,
    );
    if (removed && editing) startOver(blank, null);
  }

  const rateField = (name: "inPersonRate" | "onlineRate", label: string) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-brand-slate"
        >
          £
        </span>
        <Input
          id={name}
          inputMode="decimal"
          placeholder="0.00"
          autoComplete="off"
          maxLength={9}
          className="pl-7"
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
          {...register(name)}
        />
      </div>
      <FieldError id={`${name}-error`} message={errors[name]?.message} />
    </div>
  );

  return (
    <EditorFrame
      profileHref={profileHref}
      isDirty={isDirty}
      onSave={() => save(true)}
    >
      <div className={cn(panelStyle, "space-y-7 md:p-8")}>
        <header className="space-y-4 text-center">
          <h1 className="text-3xl font-semibold md:text-4xl">Subjects</h1>
          <p className="mx-auto max-w-3xl text-sm text-brand-slate">
            Choose the subjects and levels you teach, then enter your hourly
            rate for in-person and/or online lessons.
          </p>
        </header>
        <ol className="grid gap-6 border-y py-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, text], index) => (
            <li key={title} className="flex gap-3">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-teal-dark text-sm font-semibold text-white"
              >
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-1 text-xs leading-5 text-brand-slate">
                  {text}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <form
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            void save(false);
          }}
          noValidate
          className="space-y-5"
        >
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-xl font-semibold outline-none"
          >
            {editing ? `Edit ${editing.subject}` : "Add a subject"}
          </h2>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[1.35fr_1.15fr_0.85fr_0.85fr]">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <SubjectSearch
                key={formNumber}
                id="subject"
                subjects={catalogue.subjects}
                value={subject}
                onChange={(next) => {
                  setValue("subjectId", next?.id ?? 0, change);
                  setValue("levels", [], { shouldDirty: true });
                }}
                disabled={editing !== null}
                placeholder="Start typing and select a subject"
                aria-invalid={Boolean(errors.subjectId)}
                aria-describedby={
                  errors.subjectId ? "subject-error" : undefined
                }
              />
              <FieldError
                id="subject-error"
                message={errors.subjectId?.message}
              />
              <p className="text-xs text-brand-slate">
                Can&apos;t find your subject?{" "}
                <PlaceholderLink className="font-semibold text-brand-teal-dark underline">
                  Add your own.
                </PlaceholderLink>
              </p>
            </div>

            <fieldset
              id="levels"
              tabIndex={-1}
              className="min-w-0 space-y-2 outline-none"
              aria-describedby={errors.levels ? "levels-error" : undefined}
            >
              <legend className="mb-2 text-sm leading-none font-medium">
                Levels{" "}
                <span className="font-normal text-brand-slate">
                  (select one or more)
                </span>
              </legend>
              <div className="space-y-3 rounded-xl border p-3 text-sm">
                {subject ? null : (
                  <p className="text-brand-slate">Select a subject first.</p>
                )}
                {groups.map((group) => (
                  <div key={group.code} className="space-y-2">
                    {groups.length > 1 ? (
                      <p className="text-xs font-semibold text-brand-slate">
                        {group.name}
                      </p>
                    ) : null}
                    {group.levels.map(({ position, name }) => {
                      const key = levelKey(group.code, position);
                      return (
                        <Label key={key} className="font-normal">
                          <Checkbox
                            checked={chosenLevels.includes(key)}
                            onCheckedChange={(isChosen) =>
                              setValue(
                                "levels",
                                isChosen
                                  ? [...chosenLevels, key]
                                  : chosenLevels.filter(
                                      (other) => other !== key,
                                    ),
                                change,
                              )
                            }
                          />
                          {name}
                        </Label>
                      );
                    })}
                  </div>
                ))}
              </div>
              <FieldError id="levels-error" message={errors.levels?.message} />
            </fieldset>

            {rateField("inPersonRate", "In-person hourly rate")}
            {rateField("onlineRate", "Online hourly rate")}
          </div>

          <p className="flex items-center gap-3 rounded-lg border border-[#b9d4f3] bg-[#f1f7ff] p-4 text-sm font-medium text-brand-slate">
            <Info
              className="size-5 shrink-0 text-[#2f80ed]"
              aria-hidden="true"
            />
            Add at least one level and at least one rate (in-person or online).
            To charge different rates for some levels, add them separately.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            {editing ? (
              <Button
                variant="outline"
                className="text-brand-teal-dark"
                onClick={() => startOver(blank, null)}
              >
                Cancel
              </Button>
            ) : null}
            <Button type="submit" disabled={list.isBusy}>
              {list.isBusy
                ? "Saving…"
                : editing
                  ? "Save subject"
                  : "Add subject"}
            </Button>
          </div>
        </form>

        {list.result ? (
          <FormMessage kind={list.result.kind}>{list.result.text}</FormMessage>
        ) : null}

        <section className="space-y-5">
          <h2 className="text-xl font-semibold">Your added subjects</h2>
          {taught.length === 0 ? (
            <EmptyState>No subjects entered.</EmptyState>
          ) : (
            <ProfileTable
              columns={[
                "Subject",
                "Levels",
                "In-person (per hour)",
                "Online (per hour)",
                "Actions",
              ]}
              rows={toLines(taught).map((line) => ({
                key: line.key,
                cells: [
                  line.subject,
                  <span
                    key="levels"
                    className="flex flex-wrap gap-2 max-md:justify-end"
                  >
                    {line.levels.map(({ key, name }) => (
                      <span
                        key={key}
                        className="rounded-full bg-[#eef4fa] px-3 py-1 text-xs font-semibold"
                      >
                        {name}
                      </span>
                    ))}
                  </span>,
                  formatRate(line.levels[0].inPersonPence),
                  formatRate(line.levels[0].onlinePence),
                  <span key="actions" className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-brand-teal-dark"
                      aria-label={`Edit ${line.subject} (${levelNames(line)})`}
                      disabled={list.isBusy}
                      onClick={() => edit(line)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={`Delete ${line.subject} (${levelNames(line)})`}
                      disabled={list.isBusy}
                      onClick={() => setDeleting(line)}
                    >
                      <Trash2 aria-hidden="true" />
                      Delete
                    </Button>
                  </span>,
                ],
              }))}
            />
          )}
        </section>

        <p className="flex items-center gap-2 border-t pt-6 text-sm font-semibold">
          <HelpCircle
            className="size-5 text-brand-teal-dark"
            aria-hidden="true"
          />
          Need help? Visit our
          <PlaceholderLink className="inline-flex items-center gap-2 text-brand-teal-dark hover:underline">
            Help Centre
            <ExternalLink className="size-4" aria-hidden="true" />
          </PlaceholderLink>
        </p>
      </div>

      <Dialog
        open={deleting !== null}
        onOpenChange={(isOpen) => isOpen || setDeleting(null)}
      >
        <DialogContent>
          <DialogTitle>Delete subject?</DialogTitle>
          <DialogDescription>
            {deleting
              ? `This will remove ${deleting.subject} (${levelNames(deleting)}) and its hourly rates from your profile. Students will no longer see it.`
              : null}
          </DialogDescription>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              className="text-brand-teal-dark"
              onClick={() => setDeleting(null)}
            >
              Keep subject
            </Button>
            <Button
              className="border-destructive bg-destructive shadow-none hover:bg-destructive/90"
              onClick={() => deleting && remove(deleting)}
            >
              Delete subject
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </EditorFrame>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}
