"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Lightbulb } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import {
  StepSelectField,
  StepTextField,
} from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { requestPlaces, type SearchResult } from "@/lib/geography/client";
import { formatFullPostcode } from "@/lib/geography/postcode";
import { saveProfile } from "@/lib/profile/client";
import {
  FAMILY_TITLE_MAX,
  plainOverviewSchema,
  type PlainOverview,
} from "@/lib/profile/schema";
import { countries } from "@/lib/sign-up/schema";
import { cn } from "@/lib/utils";
import { panelStyle } from "./cards";
import { EditorFrame } from "./editor-frame";

const examples = [
  "Looking for GCSE Maths tutor in Byfleet",
  "Need help with A-Level Physics",
  "Primary English tutor for Year 5",
];

/** For parents, students and admins. */
export function PlainOverviewForm({
  values,
  profileHref,
}: {
  values: PlainOverview;
  profileHref: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState<SearchResult | "searching" | null>(null);
  const form = useForm({
    resolver: zodResolver(plainOverviewSchema),
    defaultValues: values,
  });
  const { register, setValue, getValues, setError, clearErrors, formState } =
    form;
  const { errors, isDirty, isSubmitting, isSubmitSuccessful } = formState;
  const [profileTitle, placeId, countryCode] = useWatch({
    control: form.control,
    name: ["profileTitle", "placeId", "countryCode"],
  });
  const isBusy = isSubmitting || isSubmitSuccessful || search === "searching";
  const towns =
    search !== null && search !== "searching" && search.status === "found"
      ? search.places
      : [];

  function setTown(id: number | null, town: string) {
    setValue("placeId", id, { shouldDirty: true });
    setValue("town", town, { shouldDirty: true });
  }

  /** The towns to choose from depend on the postcode, so it comes first. */
  async function findTowns() {
    const postcode = formatFullPostcode(getValues("postcode"));
    if (!postcode) {
      setError(
        "postcode",
        { message: "Enter your full postcode, such as M20 2RN" },
        { shouldFocus: true },
      );
      return;
    }
    setValue("postcode", postcode, { shouldDirty: true });
    setTown(null, "");
    clearErrors(["postcode", "town"]);
    setSearch("searching");
    setSearch(await requestPlaces("/api/places", postcode));
  }

  const submit = form.handleSubmit(async (input) => {
    const problem = await saveProfile("overview", input);
    if (problem) return setError("root", { message: problem });
    router.push(profileHref);
    // The name is also in the parts of the page that stay.
    router.refresh();
  });
  /** After a new postcode, the first press of Save lists the towns. */
  const save = () =>
    search === null && !getValues("town") ? findTowns() : submit();

  return (
    <EditorFrame profileHref={profileHref} isDirty={isDirty} onSave={save}>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold md:text-4xl">Profile Details</h1>
        <p className="text-sm text-brand-slate">
          These details help tutors understand who you are and where you&apos;re
          based.
        </p>
      </header>
      <form
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        noValidate
        className={cn(panelStyle, "space-y-6")}
      >
        <FieldBox badge="Shown to tutors">
          <StepTextField
            id="profileTitle"
            label="Short summary"
            hint="This is the first thing tutors see when browsing profiles. Keep it short and clear - include the subject, level and what you're looking for."
            maxLength={FAMILY_TITLE_MAX}
            placeholder="e.g. Looking for a GCSE Maths tutor in Byfleet"
            autoComplete="off"
            error={errors.profileTitle?.message}
            {...register("profileTitle")}
          />
          <p className="text-right text-sm text-brand-slate">
            {profileTitle.length} / {FAMILY_TITLE_MAX} characters
          </p>
        </FieldBox>

        <div className="flex flex-col gap-3 rounded-lg border border-brand-teal-line bg-brand-teal-soft p-4 lg:flex-row lg:items-center">
          <p className="flex items-center gap-3 text-sm font-semibold">
            <Lightbulb
              className="size-5 text-brand-teal-dark"
              aria-hidden="true"
            />
            Examples:
          </p>
          <div className="flex flex-wrap gap-2">
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                className="rounded-full border bg-card px-3 py-1 text-sm font-medium"
                onClick={() =>
                  setValue("profileTitle", example, { shouldDirty: true })
                }
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <FieldBox badge="Shown to tutors">
            <StepTextField
              id="preferredName"
              label="Display name"
              hint="This is the name tutors will see. Use a name you're comfortable with."
              maxLength={50}
              autoComplete="nickname"
              error={errors.preferredName?.message}
              {...register("preferredName")}
            />
          </FieldBox>
          <FieldBox badge="Shown to tutors">
            <StepSelectField
              id="countryCode"
              label="Country"
              hint="Your country is used to match you with local tutors."
              options={Object.entries(countries).map(([value, label]) => ({
                value,
                label,
              }))}
              value={countryCode}
              onChange={(value) =>
                setValue("countryCode", value as "GB", {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              error={errors.countryCode?.message}
            />
          </FieldBox>
          <FieldBox badge="Used for matching">
            <StepTextField
              id="postcode"
              label="Postcode"
              hint="Kept private. Helps us match you with nearby tutors."
              maxLength={11}
              autoComplete="postal-code"
              autoCapitalize="characters"
              readOnly={search === "searching"}
              error={errors.postcode?.message}
              {...register("postcode", {
                onChange: () => {
                  setTown(null, "");
                  setSearch(null);
                },
              })}
            />
            <Button
              type="button"
              variant="outline"
              className="w-full border-border text-brand-teal-dark"
              disabled={isBusy}
              onClick={findTowns}
            >
              {search === "searching" ? "Finding towns…" : "Find my town"}
            </Button>
          </FieldBox>
          <FieldBox badge="Shown to tutors">
            {towns.length > 0 ? (
              <StepSelectField
                id="town"
                label="Town / City"
                hint="Helps tutors find students near them."
                options={towns.map((place) => ({
                  value: String(place.geonameId),
                  label: place.label,
                }))}
                value={String(placeId ?? "")}
                onChange={(id) => {
                  const town = towns.find(
                    (place) => String(place.geonameId) === id,
                  );
                  setTown(town?.geonameId ?? null, town?.label ?? "");
                  if (town) clearErrors("town");
                }}
                error={errors.town?.message}
              />
            ) : (
              <StepTextField
                id="town"
                label="Town / City"
                hint={
                  search === null || search === "searching"
                    ? "To change it, use Find my town."
                    : "We could not list the towns near that postcode. Please check the postcode, or type your town here."
                }
                readOnly={search === null || search === "searching"}
                maxLength={80}
                error={errors.town?.message}
                {...register("town")}
              />
            )}
          </FieldBox>
        </div>

        {errors.root?.message ? (
          <FormMessage kind="error">{errors.root.message}</FormMessage>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" disabled={isBusy || !isDirty}>
            {isBusy && search !== "searching" ? "Saving…" : "Save changes"}
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </form>
    </EditorFrame>
  );
}

/** Says beside each field who can see it. */
function FieldBox({
  badge,
  children,
}: {
  badge: "Shown to tutors" | "Used for matching";
  children: ReactNode;
}) {
  return (
    <div className="relative space-y-2">
      <span className="absolute -top-1 right-0 rounded-full border bg-muted px-2.5 py-0.5 text-xs font-semibold text-brand-slate">
        {badge}
      </span>
      {children}
    </div>
  );
}
