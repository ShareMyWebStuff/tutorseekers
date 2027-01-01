"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  LockKeyhole,
  Plus,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import {
  StepSelectField,
  StepTextField,
} from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { certificateRules } from "@/lib/files/rules";
import type { OwnQualification } from "@/lib/profile/qualifications";
import {
  MAX_QUALIFICATION_SUBJECTS,
  qualificationLevels,
  qualificationSchema,
  qualificationYears,
  type QualificationInput,
} from "@/lib/profile/schema";
import { uploadQualification } from "@/lib/profile/upload";
import { cn } from "@/lib/utils";
import { panelStyle, ReviewNote } from "./cards";
import { EditorFrame } from "./editor-frame";
import { FilePicker, fileProblem } from "./file-picker";

const steps = ["Certificate upload", "Qualification details", "Subjects"];
const detailFields = ["name", "institute", "level", "year"] as const;
const blankSubject = { subject: "", grade: "" };

/** Adds a qualification, or changes one, in three steps. */
export function QualificationEditor({
  qualification,
  profileHref,
}: {
  qualification?: OwnQualification;
  profileHref: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(
    null,
  );
  const [problem, setProblem] = useState<string | null>(null);
  /** How much has been sent. Null when nothing is being saved. */
  const [percent, setPercent] = useState<number | null>(null);
  const isBusy = percent !== null;
  const [hasMoved, setHasMoved] = useState(false);
  const { control, register, trigger, handleSubmit, formState } =
    useForm<QualificationInput>({
      resolver: zodResolver(qualificationSchema),
      mode: "onTouched",
      defaultValues: {
        id: qualification?.id,
        name: qualification?.name ?? "",
        institute: qualification?.institute ?? "",
        level: qualification?.level ?? "",
        year: qualification?.year,
        subjects: qualification?.subjects ?? [blankSubject],
      },
    });
  const { errors, isDirty } = formState;
  const subjects = useFieldArray({ control, name: "subjects" });

  useEffect(() => {
    if (picked) return () => URL.revokeObjectURL(picked.url);
  }, [picked]);

  function goTo(next: number) {
    setProblem(null);
    setStep(next);
    setHasMoved(true);
  }

  function pick(file: File) {
    const wrong = fileProblem(file, "file", certificateRules);
    setProblem(wrong);
    if (!wrong) setPicked({ file, url: URL.createObjectURL(file) });
  }

  const hasCertificate = Boolean(picked || qualification);
  const needsCertificate = () => {
    if (step !== 0) goTo(0);
    setProblem("Please choose your certificate.");
  };

  async function next() {
    if (step === 0) {
      if (hasCertificate) goTo(1);
      else needsCertificate();
    } else if (await trigger(detailFields, { shouldFocus: true })) {
      goTo(2);
    }
  }

  const save = handleSubmit(
    async (values) => {
      if (!hasCertificate) return needsCertificate();
      setProblem(null);
      setPercent(0);
      const failure = await uploadQualification(
        values,
        picked?.file ?? null,
        setPercent,
      );
      if (failure) {
        setProblem(failure);
        setPercent(null);
      } else {
        router.push(profileHref);
        // So the profile does not show what it looked like before.
        router.refresh();
      }
    },
    (wrong) => {
      const isInDetails = detailFields.some((field) => wrong[field]);
      if (!hasCertificate) needsCertificate();
      else if (isInDetails && step !== 1) goTo(1);
      else if (!isInDetails && step !== 2) goTo(2);
    },
  );

  const savedPicture = qualification?.certificate.isPicture
    ? qualification.certificate.url
    : null;
  const preview = picked
    ? picked.file.type.startsWith("image/")
      ? picked.url
      : null
    : savedPicture;

  return (
    <EditorFrame
      profileHref={profileHref}
      isDirty={(isDirty || picked !== null) && !isBusy}
      onSave={save}
    >
      <div className={cn(panelStyle, "space-y-7 md:p-8")}>
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold md:text-3xl">
            {qualification ? "Edit Qualification" : "Qualifications"}
          </h1>
          <p className="text-sm text-brand-slate">
            Add your qualifications so families can see what you have studied
            and achieved.
          </p>
        </header>
        <StepList current={step} />
        {qualification?.note ? (
          <ReviewNote id="qualification-note" note={qualification.note} />
        ) : null}

        <div className="grid gap-6 border-t pt-7 lg:grid-cols-[minmax(0,1fr)_250px]">
          <form
            noValidate
            className="min-w-0 space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              if (isBusy) return;
              void (step === 2 ? save() : next());
            }}
          >
            <StepHeading key={step} shouldFocus={hasMoved}>
              Step {step + 1} of 3: {steps[step]}
            </StepHeading>

            {step === 0 ? (
              <>
                <p className="text-sm text-brand-slate">
                  Upload proof of your qualification. This can be a certificate,
                  transcript or confirmation letter.
                </p>
                <FilePicker
                  id="certificate"
                  rules={certificateRules}
                  title={
                    hasCertificate
                      ? "Choose a different file"
                      : "Drag and drop your file here, or click to choose one"
                  }
                  describedBy={problem ? "qualification-problem" : undefined}
                  onPick={pick}
                />
                {preview ? (
                  // Not next/image, as only this person may see it.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={preview}
                    alt="Your certificate"
                    className="max-h-80 w-full rounded-lg border bg-card object-contain"
                  />
                ) : null}
                {picked ? (
                  <p className="flex items-center gap-3 text-sm font-semibold wrap-anywhere">
                    <FileText
                      className="size-5 shrink-0 text-brand-teal-dark"
                      aria-hidden="true"
                    />
                    {picked.file.name}
                  </p>
                ) : qualification && !savedPicture ? (
                  <a
                    href={qualification.certificate.url}
                    className="inline-flex items-center gap-3 text-sm font-semibold text-brand-teal-dark underline underline-offset-4 hover:no-underline"
                  >
                    <FileText className="size-5 shrink-0" aria-hidden="true" />
                    Download your certificate (PDF)
                  </a>
                ) : null}
                <p className="flex items-start gap-3 text-sm text-brand-slate">
                  <LockKeyhole
                    className="size-5 shrink-0 text-brand-teal-dark"
                    aria-hidden="true"
                  />
                  Your certificate is only used to check your qualification. It
                  is never shown to families.
                </p>
              </>
            ) : null}

            {step === 1 ? (
              <div className="grid items-start gap-6 md:grid-cols-2">
                <StepTextField
                  id="name"
                  label="Qualification name (optional)"
                  placeholder="e.g. BSc Mathematics"
                  error={errors.name?.message}
                  {...register("name")}
                />
                <StepTextField
                  id="institute"
                  label="Institute or awarding body"
                  placeholder="e.g. University of Manchester, AQA"
                  error={errors.institute?.message}
                  {...register("institute")}
                />
                <div>
                  <StepTextField
                    id="level"
                    label="Level"
                    placeholder="Type or choose a level"
                    list="qualification-levels"
                    autoComplete="off"
                    error={errors.level?.message}
                    {...register("level")}
                  />
                  <datalist id="qualification-levels">
                    {qualificationLevels.map((level) => (
                      <option key={level} value={level} />
                    ))}
                  </datalist>
                </div>
                <Controller
                  control={control}
                  name="year"
                  render={({ field }) => (
                    <StepSelectField
                      id="year"
                      label="Year awarded"
                      emptyLabel="Choose a year"
                      options={qualificationYears().map((year) => ({
                        value: String(year),
                        label: String(year),
                      }))}
                      value={field.value ? String(field.value) : ""}
                      onChange={(value) => field.onChange(Number(value))}
                      error={
                        errors.year && "Please select the year it was awarded."
                      }
                    />
                  )}
                />
              </div>
            ) : null}

            {step === 2 ? (
              <>
                <p className="text-sm text-brand-slate">
                  Add the subjects and grades covered by this qualification.
                </p>
                <ul className="space-y-3">
                  {subjects.fields.map(({ id }, index) => (
                    <li
                      key={id}
                      className="grid items-start gap-3 rounded-lg border bg-[#f8fafc] p-4 md:grid-cols-[1fr_200px_auto]"
                    >
                      <StepTextField
                        id={`subject-${index}`}
                        label={`Subject ${index + 1}`}
                        error={errors.subjects?.[index]?.subject?.message}
                        {...register(`subjects.${index}.subject`)}
                      />
                      <StepTextField
                        id={`grade-${index}`}
                        label={`Grade ${index + 1}`}
                        error={errors.subjects?.[index]?.grade?.message}
                        {...register(`subjects.${index}.grade`)}
                      />
                      <Button
                        variant="outline"
                        className="md:mt-5.5"
                        aria-label={`Remove subject ${index + 1}`}
                        disabled={subjects.fields.length === 1}
                        onClick={() => subjects.remove(index)}
                      >
                        <Trash2 aria-hidden="true" />
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
                <Button
                  variant="outline"
                  disabled={
                    subjects.fields.length >= MAX_QUALIFICATION_SUBJECTS
                  }
                  onClick={() => subjects.append(blankSubject)}
                >
                  <Plus aria-hidden="true" />
                  Add another subject
                </Button>
              </>
            ) : null}

            {problem ? (
              <div id="qualification-problem">
                <FormMessage kind="error">{problem}</FormMessage>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <Button
                variant="outline"
                disabled={isBusy}
                onClick={() =>
                  step === 0 ? router.push(profileHref) : goTo(step - 1)
                }
              >
                {step === 0 ? "Cancel" : "Back"}
              </Button>
              <Button type="submit" disabled={isBusy} className="min-w-44">
                {step < 2 ? (
                  <>
                    Next: {steps[step + 1]}
                    <ArrowRight aria-hidden="true" />
                  </>
                ) : percent === null ? (
                  "Save Qualification"
                ) : percent < 100 ? (
                  `Saving ${percent}%`
                ) : (
                  "Checking…"
                )}
              </Button>
            </div>
          </form>
          <Help step={step} />
        </div>
      </div>
    </EditorFrame>
  );
}

/** Takes the focus after moving to a step, so screen readers read it out. */
function StepHeading({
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
    <h2 ref={ref} tabIndex={-1} className="text-xl font-semibold outline-none">
      {children}
    </h2>
  );
}

function StepList({ current }: { current: number }) {
  return (
    <ol className="mx-auto flex w-full max-w-3xl text-center">
      {steps.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? "step" : undefined}
          className="relative flex flex-1 flex-col items-center gap-2"
        >
          {index < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-4.5 right-[calc(-50%+18px)] left-[calc(50%+18px)] h-0.5",
                index < current ? "bg-brand-teal-dark" : "bg-border",
              )}
            />
          ) : null}
          <span
            className={cn(
              "relative flex size-9 items-center justify-center rounded-full border text-sm font-semibold",
              index <= current
                ? "border-brand-teal-dark bg-brand-teal-dark text-white"
                : "bg-card text-brand-slate",
            )}
          >
            {index < current ? (
              <CheckCircle2 className="size-5" aria-label="Done" />
            ) : (
              index + 1
            )}
          </span>
          <span className="text-xs font-semibold">{label}</span>
        </li>
      ))}
    </ol>
  );
}

const proofs = [
  "Certificate",
  "Transcript",
  "Confirmation letter",
  "Official document",
];
const examples = [
  ["Qualification name", "BSc Mathematics"],
  ["Institute or awarding body", "University of Manchester, AQA"],
  ["Level", "Degree, A-Level, GCSE, BTEC, PGCE"],
];

function Help({ step }: { step: number }) {
  return (
    <aside className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-5 text-sm leading-6 lg:self-start">
      <h2 className="flex items-center gap-3 text-base font-semibold">
        <HelpCircle
          className="size-5 text-brand-teal-dark"
          aria-hidden="true"
        />
        Need help?
      </h2>
      {step === 0 ? (
        <>
          <p className="mt-3">Any of these will do:</p>
          <ul className="mt-3 space-y-2 font-semibold">
            {proofs.map((proof) => (
              <li key={proof} className="flex items-center gap-3">
                <CheckCircle2
                  className="size-5 text-brand-teal-dark"
                  aria-hidden="true"
                />
                {proof}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {step === 1 ? (
        <>
          <p className="mt-3">Here are some examples:</p>
          <dl className="mt-3 space-y-3">
            {examples.map(([label, example]) => (
              <div key={label}>
                <dt className="font-semibold">{label}</dt>
                <dd>{example}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : null}
      {step === 2 ? (
        <p className="mt-3">
          Add a line for each subject, such as Maths with grade A, or a whole
          degree with 2:1. Our team checks each qualification before others see
          it.
        </p>
      ) : null}
    </aside>
  );
}
