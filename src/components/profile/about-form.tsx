"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  Lightbulb,
  Quote,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveProfile } from "@/lib/profile/client";
import type { OwnProfile } from "@/lib/profile/read";
import {
  ABOUT_MAX,
  tutorAboutSchema,
  type AboutField,
} from "@/lib/profile/schema";
import type { Role } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { panelStyle, ReviewNote, RoundIcon } from "./cards";
import { EditorFrame } from "./editor-frame";

type FieldText = {
  field: AboutField;
  label: string;
  badge?: "Recommended" | "Optional";
  description: string;
  placeholder: string;
  advice?: string;
};

const advice = "We recommend at least 100 characters (3-5 sentences).";
const tutorFields: FieldText[] = [
  {
    field: "aboutYou",
    label: "About me",
    badge: "Recommended",
    description:
      "Introduce yourself, the subjects you teach and the type of students you help.",
    placeholder:
      "Example: I'm a friendly Maths tutor based in Woking. I help GCSE students build confidence, understand tricky topics and prepare for exams.",
    advice,
  },
  {
    field: "experience",
    label: "My teaching experience",
    badge: "Optional",
    description:
      "Share your tutoring, teaching, mentoring or subject experience.",
    placeholder:
      "Example: I have 5 years' experience supporting KS3 and GCSE students. I've helped students improve their confidence, prepare for exams and strengthen core skills.",
    advice,
  },
  {
    field: "methods",
    label: "How I teach",
    badge: "Recommended",
    description:
      "Explain what lessons with you are like and how you support students.",
    placeholder:
      "Example: My lessons are structured, calm and focused on progress. I use clear explanations, worked examples and practice questions, then adapt each lesson to the student's needs.",
    advice,
  },
];
const familyFields: FieldText[] = [
  {
    field: "aboutYou",
    label: "Tell tutors more about what you're looking for",
    description:
      "Include any key details like topics, challenges, preferred days/times or anything else tutors should know.",
    placeholder: "Describe what you are looking for.",
  },
];
const adminFields: FieldText[] = [
  {
    field: "aboutYou",
    label: "About me",
    description: "Introduce yourself to members.",
    placeholder: "",
  },
];

const example =
  "Looking for a GCSE Maths tutor for Year 10. My daughter needs help with algebra and exam technique. She would like to build confidence and improve her grades. Prefer online lessons on weekday evenings or weekends.";

const writingTips = [
  "Write in the first person",
  "Be friendly and professional",
  "Mention the subjects and levels you teach",
  "Explain how you help students improve",
  "Use short paragraphs",
  "Check spelling before saving",
];

const count = (value: number) => value.toLocaleString("en-GB");

export function AboutForm({
  role,
  about,
  profileHref,
  publicHref,
}: {
  role: Role;
  about: Pick<OwnProfile["about"], "text" | "notes">;
  profileHref: string;
  /** What other people see. */
  publicHref: string;
}) {
  const router = useRouter();
  const isTutor = role === "tutor";
  const isFamily = role === "parent" || role === "student";
  const fields = isTutor ? tutorFields : isFamily ? familyFields : adminFields;

  const { register, handleSubmit, setValue, setError, control, formState } =
    useForm({
      resolver: zodResolver(tutorAboutSchema),
      defaultValues: about.text,
    });
  const { errors, isDirty, isSubmitting, isSubmitSuccessful } = formState;
  const values = useWatch({ control });
  const isBusy = isSubmitting || isSubmitSuccessful;

  const save = handleSubmit(async (input) => {
    const problem = await saveProfile(
      "about",
      isTutor ? input : { aboutYou: input.aboutYou },
    );
    if (problem) return setError("root", { message: problem });
    router.push(profileHref);
  });

  const message = errors.root?.message ? (
    <FormMessage kind="error">{errors.root.message}</FormMessage>
  ) : null;

  return (
    <EditorFrame profileHref={profileHref} isDirty={isDirty} onSave={save}>
      {isTutor ? null : (
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold md:text-4xl">About You</h1>
          {isFamily ? (
            <p className="text-sm text-brand-slate">
              Tell tutors what you&apos;re looking for so they can decide if
              they&apos;re a good fit.
            </p>
          ) : null}
        </header>
      )}
      <form method="post" onSubmit={save} noValidate className="space-y-5">
        <div
          className={cn(
            "grid gap-5 lg:items-start",
            role !== "admin" && "lg:grid-cols-[minmax(0,1fr)_350px]",
          )}
        >
          <div className={cn(panelStyle, "space-y-7")}>
            {isTutor ? (
              <header className="space-y-3">
                <h1 className="text-3xl font-semibold">About You</h1>
                <p className="text-sm text-brand-slate">
                  Tell students and parents what makes you a great tutor. These
                  sections will appear on your public profile once our team has
                  checked them.
                </p>
                <p className="flex items-center gap-3 rounded-lg border border-[#b9d4f3] bg-[#f1f7ff] p-4 text-sm font-medium text-brand-slate">
                  <Info
                    className="size-5 shrink-0 text-[#2f80ed]"
                    aria-hidden="true"
                  />
                  You can complete one or more sections now and return later to
                  edit.
                </p>
              </header>
            ) : null}

            {fields.map(({ field, label, badge, description, ...rest }) => {
              const error = errors[field]?.message;
              const note = isTutor ? about.notes[field] : null;
              return (
                <div key={field} className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <Label htmlFor={field} className="text-base font-semibold">
                      {label}
                    </Label>
                    {badge ? (
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-semibold",
                          badge === "Optional"
                            ? "bg-muted text-brand-slate"
                            : "bg-[#dff7ef] text-brand-teal-dark",
                        )}
                      >
                        {badge}
                      </span>
                    ) : null}
                  </div>
                  <p id={`${field}-hint`} className="text-sm text-brand-slate">
                    {description}
                  </p>
                  <Textarea
                    id={field}
                    placeholder={rest.placeholder}
                    maxLength={ABOUT_MAX}
                    aria-invalid={Boolean(error)}
                    aria-describedby={[
                      `${field}-hint`,
                      error && `${field}-error`,
                      note && `${field}-note`,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    className={cn("resize-y leading-7", !isTutor && "min-h-52")}
                    {...register(field)}
                  />
                  {error ? (
                    <p
                      id={`${field}-error`}
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {error}
                    </p>
                  ) : null}
                  {note ? (
                    <ReviewNote id={`${field}-note`} note={note} />
                  ) : null}
                  <div className="flex flex-col gap-1 text-xs font-medium text-brand-slate sm:flex-row sm:justify-between">
                    <p>{rest.advice}</p>
                    <p>
                      {count(values[field]?.length ?? 0)} / {count(ABOUT_MAX)}{" "}
                      characters
                    </p>
                  </div>
                </div>
              );
            })}

            {isFamily ? (
              <p className="flex items-center gap-3 rounded-lg border border-brand-teal-line bg-brand-teal-soft p-4 text-sm font-medium text-brand-slate">
                <ShieldCheck
                  className="size-5 shrink-0 text-brand-teal-dark"
                  aria-hidden="true"
                />
                Profiles with clear, detailed descriptions get more responses
                from tutors.
              </p>
            ) : null}
            {isTutor ? null : (
              <>
                {message}
                <div className="flex justify-end">
                  <Button type="submit" disabled={isBusy || !isDirty}>
                    {isBusy
                      ? "Saving…"
                      : isFamily
                        ? "Save and improve my matches"
                        : "Save changes"}
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}
          </div>

          {isTutor ? <TutorAdvice publicHref={publicHref} /> : null}
          {isFamily ? (
            <aside aria-labelledby="example" className={panelStyle}>
              <h2
                id="example"
                className="flex items-center gap-3 font-semibold"
              >
                <Quote
                  className="size-6 text-brand-teal-dark"
                  aria-hidden="true"
                />
                Example of a good description
              </h2>
              <p className="mt-5 rounded-lg bg-[#dff7ef] p-5 text-sm leading-7">
                {example}
              </p>
              <button
                type="button"
                className="mt-5 text-sm font-semibold text-brand-teal-dark underline underline-offset-4"
                onClick={() =>
                  setValue("aboutYou", example, { shouldDirty: true })
                }
              >
                Use this as inspiration
              </button>
            </aside>
          ) : null}
        </div>

        {isTutor ? (
          <>
            {message}
            <div className={cn(panelStyle, "p-4")}>
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <p className="flex flex-1 items-center gap-3 rounded-lg bg-[#f1f7ff] p-4 text-sm font-medium text-brand-slate">
                  <ShieldCheck className="size-6 shrink-0" aria-hidden="true" />
                  A complete profile builds trust and helps students and parents
                  choose you.
                </p>
                <Button
                  type="submit"
                  size="lg"
                  className="min-w-40"
                  disabled={isBusy || !isDirty}
                >
                  {isBusy ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </form>
    </EditorFrame>
  );
}

function TutorAdvice({ publicHref }: { publicHref: string }) {
  return (
    <aside aria-label="Writing advice" className="space-y-5">
      <section className={panelStyle}>
        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <RoundIcon icon={Lightbulb} className="size-10" />
          Writing tips
        </h2>
        <ul className="mt-5 space-y-3">
          {writingTips.map((tip) => (
            <li key={tip} className="flex gap-3 text-sm font-semibold">
              <CheckCircle2
                className="size-5 shrink-0 fill-[#159a63] text-white"
                aria-hidden="true"
              />
              {tip}
            </li>
          ))}
        </ul>
      </section>

      <section className={panelStyle}>
        <h2 className="text-xl font-semibold">Profile preview</h2>
        <p className="mt-2 text-sm text-brand-slate">
          This is how students and parents will see your information.
        </p>
        <div className="mt-5 overflow-hidden rounded-lg border">
          <div className="flex items-center gap-4 border-b bg-[#f8fafc] p-4">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-[#8aa0b4]">
              <UserRound className="size-7" aria-hidden="true" />
            </span>
            <div className="flex-1 space-y-2">
              <span className="block h-3 w-28 rounded-full bg-border" />
              <span className="block h-3 w-44 max-w-full rounded-full bg-muted" />
            </div>
          </div>
          <div className="space-y-5 p-4">
            {tutorFields.map(({ field, label }) => (
              <div key={field} className="space-y-2">
                <p className="text-sm font-semibold">{label}</p>
                <span className="block h-2.5 rounded-full bg-border" />
                <span className="block h-2.5 w-11/12 rounded-full bg-muted" />
                <span className="block h-2.5 w-4/5 rounded-full bg-muted" />
              </div>
            ))}
          </div>
        </div>
        <Link
          href={publicHref}
          target="_blank"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-teal-dark hover:underline"
        >
          View my profile (opens in a new tab)
          <ExternalLink className="size-4" aria-hidden="true" />
        </Link>
      </section>
    </aside>
  );
}
