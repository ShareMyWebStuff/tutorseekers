"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Pencil, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import { StepSelectField } from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { languageSchema } from "@/lib/profile/schema";
import type { KnownLanguage } from "@/lib/profile/teaching";
import { cn } from "@/lib/utils";
import { EmptyState, panelStyle } from "./cards";
import { EditorFrame } from "./editor-frame";
import { ProfileTable } from "./profile-table";
import { useListEditor } from "./use-list-editor";

type Choice = { id: number; name: string };
// Zero is "Not Selected".
const blank = {
  languageId: 0,
  isNative: false,
  spokenLevelId: 0,
  writtenLevelId: 0,
};

const toOptions = (choices: Choice[]) =>
  choices.map(({ id, name }) => ({ value: String(id), label: name }));

export function LanguagesEditor({
  known,
  languages,
  levels,
  profileHref,
}: {
  known: KnownLanguage[];
  languages: Choice[];
  levels: Choice[];
  profileHref: string;
}) {
  const [editing, setEditing] = useState<KnownLanguage | null>(null);
  const list = useListEditor(profileHref);
  /** Has the focus after Edit, so the form comes into view. */
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { handleSubmit, setValue, reset, control, formState } = useForm({
    resolver: zodResolver(languageSchema),
    defaultValues: blank,
  });
  const { errors, isDirty } = formState;
  const values = useWatch({ control }) as typeof blank;

  const choices = editing
    ? [editing]
    : languages.filter(({ id }) => !known.some((row) => row.id === id));

  function stopEditing() {
    setEditing(null);
    reset(blank);
  }

  const save = (thenLeave: boolean) =>
    handleSubmit(async (input) => {
      const name = choices.find(({ id }) => id === input.languageId)?.name;
      const saved = await list.change(
        "languages",
        input,
        `${name} ${editing ? "updated" : "added"} successfully.`,
      );
      if (!saved) return;
      stopEditing();
      if (thenLeave) list.leave();
    })();

  function edit(language: KnownLanguage) {
    list.clearResult();
    setEditing(language);
    reset({
      languageId: language.id,
      isNative: language.isNative,
      spokenLevelId: language.spokenLevelId,
      writtenLevelId: language.writtenLevelId,
    });
    headingRef.current?.focus();
  }

  async function remove(language: KnownLanguage) {
    const removed = await list.change(
      "languages/remove",
      { languageId: language.id },
      `${language.name} deleted.`,
    );
    if (removed && editing?.id === language.id) stopEditing();
  }

  const numberField = (
    name: "languageId" | "spokenLevelId" | "writtenLevelId",
    label: string,
    options: Choice[],
  ) => (
    <StepSelectField
      id={name}
      label={label}
      options={toOptions(options)}
      value={values[name] ? String(values[name]) : ""}
      onChange={(value) =>
        setValue(name, Number(value), {
          shouldDirty: true,
          shouldValidate: formState.isSubmitted,
        })
      }
      error={errors[name] && `${label} must be selected.`}
    />
  );

  return (
    <EditorFrame
      profileHref={profileHref}
      isDirty={isDirty}
      onSave={() => save(true)}
    >
      <div className={cn(panelStyle, "space-y-6 md:p-7")}>
        <header className="space-y-3 border-b pb-6">
          <h1 className="text-2xl font-semibold md:text-3xl">Languages</h1>
          <p className="text-sm text-brand-slate">
            Add the languages you speak so families can find tutors who
            communicate in their preferred language.
          </p>
        </header>

        <form
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            void save(false);
          }}
          noValidate
          className="space-y-5 border-b pb-5"
        >
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-lg font-semibold outline-none"
          >
            {editing ? `Edit ${editing.name}` : "Add a language"}
          </h2>
          <div className="grid gap-x-6 gap-y-5 lg:grid-cols-2">
            {numberField("languageId", "Language", choices)}
            <StepSelectField
              id="isNative"
              label="Native speaker?"
              options={[{ value: "yes", label: "Yes" }]}
              emptyLabel="No"
              value={values.isNative ? "yes" : ""}
              onChange={(value) =>
                setValue("isNative", value === "yes", { shouldDirty: true })
              }
            />
            {numberField("spokenLevelId", "Spoken proficiency", levels)}
            {numberField("writtenLevelId", "Written proficiency", levels)}
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            {editing ? (
              <Button
                variant="outline"
                className="text-brand-teal-dark"
                onClick={stopEditing}
              >
                Cancel
              </Button>
            ) : null}
            <Button type="submit" disabled={list.isBusy}>
              <Plus aria-hidden="true" />
              {list.isBusy
                ? "Saving…"
                : editing
                  ? "Save language"
                  : "Add language"}
            </Button>
          </div>
        </form>

        {list.result ? (
          <FormMessage kind={list.result.kind}>{list.result.text}</FormMessage>
        ) : null}

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Your languages</h2>
          {known.length === 0 ? (
            <EmptyState>No languages entered.</EmptyState>
          ) : (
            <ProfileTable
              columns={[
                "Language",
                "Native speaker",
                "Spoken proficiency",
                "Written proficiency",
                "Actions",
              ]}
              rows={known.map((language) => ({
                key: language.id,
                cells: [
                  language.name,
                  language.isNative ? "Yes" : "No",
                  language.spokenLevel,
                  language.writtenLevel,
                  <span key="actions" className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-brand-teal-dark"
                      aria-label={`Edit ${language.name}`}
                      disabled={list.isBusy}
                      onClick={() => edit(language)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={`Delete ${language.name}`}
                      disabled={list.isBusy}
                      onClick={() => remove(language)}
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

        <p className="flex gap-3 rounded-xl border border-brand-teal-line bg-brand-teal-soft px-5 py-4 text-sm font-medium text-brand-slate">
          <Info
            className="mt-0.5 size-5 shrink-0 text-brand-teal-dark"
            aria-hidden="true"
          />
          Tip: The more languages you add, the easier it is for families to find
          and connect with you.
        </p>
      </div>
    </EditorFrame>
  );
}
