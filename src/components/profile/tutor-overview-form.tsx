"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  BookOpen,
  Car,
  Check,
  GraduationCap,
  House,
  Info,
  Monitor,
  School,
  ShieldCheck,
  Star,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import { StepTextField } from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { saveProfile } from "@/lib/profile/client";
import {
  travelOptions,
  TUTOR_TITLE_MAX,
  tutorOverviewSchema,
  type TutorOverview,
} from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { CardHeading, panelStyle, ReviewNote } from "./cards";
import { EditorFrame } from "./editor-frame";

type Preference = Exclude<keyof TutorOverview, "profileTitle">;

const preferences: { name: Preference; label: string; icon: LucideIcon }[] = [
  { name: "teachesAtHome", label: "Tutor from home", icon: House },
  { name: "travelMiles", label: "Travel to students", icon: Car },
  { name: "teachesOnline", label: "Tutor online", icon: Monitor },
  { name: "qualifiedTeacher", label: "Qualified teacher", icon: School },
  { name: "inEducation", label: "Currently in education", icon: BookOpen },
  { name: "hasDegree", label: "Has a degree", icon: GraduationCap },
];

const yesNo = [
  { value: "false", label: "No" },
  { value: "true", label: "Yes" },
];
const travel = travelOptions.map(({ miles, label }) => ({
  value: String(miles),
  label,
}));

const guidance = [
  {
    title: "Good profile titles are:",
    icon: Check,
    items: [
      "Clear, short, and specific",
      "Written in professional, trustworthy language",
      "Focused on your subject, level, or tutoring style",
      "Easy for a parent or student to understand at a glance",
    ],
  },
  {
    title: "Your title may be rejected if it:",
    icon: X,
    items: [
      "Is too long or reads like a full sentence",
      "Contains spelling, grammar, or punctuation mistakes",
      "Sounds exaggerated, promotional, or sales-focused",
      "Includes contact details, links, prices, discounts, or offers",
      "Makes guarantees or claims that cannot be verified",
      "Uses misleading, offensive, or inappropriate wording",
    ],
  },
  {
    title: "Examples of good titles:",
    icon: Star,
    items: [
      "Friendly GCSE Maths Tutor",
      "Experienced Algebra Tutor for Secondary Students",
      "Patient Maths Tutor Helping Build Confidence",
      "Primary and Secondary Maths Tutor",
    ],
  },
];

export function TutorOverviewForm({
  values,
  titleNote,
  profileHref,
}: {
  values: TutorOverview;
  titleNote: string | null;
  profileHref: string;
}) {
  const router = useRouter();
  const { register, handleSubmit, setValue, setError, control, formState } =
    useForm({
      resolver: zodResolver(tutorOverviewSchema),
      defaultValues: values,
    });
  const current = useWatch({ control });
  const { errors, isDirty, isSubmitting, isSubmitSuccessful } = formState;
  const isBusy = isSubmitting || isSubmitSuccessful;

  const save = handleSubmit(async (input) => {
    const problem = await saveProfile("overview", input);
    if (problem) return setError("root", { message: problem });
    router.push(profileHref);
  });

  return (
    <EditorFrame profileHref={profileHref} isDirty={isDirty} onSave={save}>
      <form
        method="post"
        onSubmit={save}
        noValidate
        className={cn(panelStyle, "mx-auto max-w-[980px] space-y-7 md:p-8")}
      >
        <header className="space-y-2 border-b pb-6 text-center">
          <h1 className="text-2xl font-semibold">Your Tutor Profile Details</h1>
          <p className="text-sm text-brand-slate">
            These details help families understand who you are and how you
            tutor.
          </p>
          <p className="flex items-center justify-center gap-2 text-xs text-brand-slate">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            Your full address and contact details are not shown publicly.
          </p>
        </header>

        <section className="space-y-4">
          <CardHeading icon={UserRound}>
            1. Basic profile information
          </CardHeading>
          <StepTextField
            id="profileTitle"
            label="Profile Title"
            maxLength={TUTOR_TITLE_MAX}
            placeholder="e.g. Friendly, experienced Maths tutor"
            autoComplete="off"
            error={errors.profileTitle?.message}
            {...register("profileTitle")}
          />
          {titleNote ? <ReviewNote id="title-note" note={titleNote} /> : null}
          <p className="flex gap-2 text-xs text-brand-slate">
            <Info className="size-4 shrink-0" aria-hidden="true" />
            Families will see this as your headline once our team has checked
            it. Keep it short, professional, and focused on what you teach.
          </p>
          <div className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-5 text-sm">
            <h3 className="font-semibold">What your profile title is for</h3>
            <p className="mt-1">
              Your profile title is the short headline families see first. It
              should quickly explain what you teach, who you teach, and what
              makes your tutoring helpful.
            </p>
            <div className="mt-5 grid gap-5 border-brand-teal-line md:grid-cols-3 md:divide-x md:divide-brand-teal-line">
              {guidance.map(({ title, icon: Icon, items }) => (
                <div key={title} className="md:pr-4">
                  <h4 className="font-semibold">{title}</h4>
                  <ul className="mt-3 space-y-2">
                    {items.map((item) => (
                      <li key={item} className="flex gap-2">
                        <Icon
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            Icon === X
                              ? "text-destructive"
                              : "text-brand-teal-dark",
                          )}
                          aria-hidden="true"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t pt-7">
          <CardHeading icon={GraduationCap}>
            2. Tutoring preferences
          </CardHeading>
          <p className="text-sm text-brand-slate">
            Help families know how you prefer to tutor.
          </p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {preferences.map(({ name, label, icon: Icon }) => {
              const items = name === "travelMiles" ? travel : yesNo;
              return (
                <div key={name} className="space-y-2">
                  <Label htmlFor={name}>
                    <Icon
                      className="size-4 text-brand-teal-dark"
                      aria-hidden="true"
                    />
                    {label}
                  </Label>
                  <Select
                    items={items}
                    value={String(current[name])}
                    onValueChange={(value) =>
                      setValue(
                        name,
                        name === "travelMiles"
                          ? Number(value)
                          : value === "true",
                        { shouldDirty: true },
                      )
                    }
                  >
                    <SelectTrigger id={name}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {items.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
          </div>
        </section>

        {errors.root?.message ? (
          <FormMessage kind="error">{errors.root.message}</FormMessage>
        ) : null}
        <div className="flex justify-end border-t pt-5">
          <Button type="submit" disabled={isBusy || !isDirty}>
            {isBusy ? "Saving…" : "Save Profile Details"}
          </Button>
        </div>
      </form>
    </EditorFrame>
  );
}
