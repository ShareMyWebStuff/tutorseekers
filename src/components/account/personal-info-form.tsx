"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormMessage } from "@/components/form/form-message";
import { CardHeading, panelStyle } from "@/components/profile/cards";
import { EditorFrame } from "@/components/profile/editor-frame";
import {
  PostcodeField,
  TownField,
  useTownSearch,
} from "@/components/profile/town-fields";
import {
  StepSelectField,
  StepTextField,
} from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { saveProfile } from "@/lib/profile/client";
import { personalInfoSchema, type PersonalInfo } from "@/lib/profile/schema";
import { countries, titles } from "@/lib/sign-up/schema";
import { cn } from "@/lib/utils";

const titleOptions = titles.map((title) => ({ value: title, label: title }));
const countryOptions = Object.entries(countries).map(([value, label]) => ({
  value,
  label,
}));
const gridStyle = "grid items-start gap-4 md:grid-cols-2";

/** For tutors. Everyone else changes these with their profile. */
export function PersonalInfoForm({
  values,
  activityCenterHref,
}: {
  /** No title if they have not chosen one. */
  values: Omit<PersonalInfo, "title"> & Partial<Pick<PersonalInfo, "title">>;
  activityCenterHref: string;
}) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const form = useForm<
    z.input<typeof personalInfoSchema>,
    unknown,
    PersonalInfo
  >({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: values,
  });
  const townSearch = useTownSearch(form);
  const { register, setValue, setError, reset, formState } = form;
  const { errors, isDirty, isSubmitting } = formState;
  const [title, countryCode] = useWatch({
    control: form.control,
    name: ["title", "countryCode"],
  });
  const isBusy = isSubmitting || townSearch.isSearching;

  async function save({ thenLeave }: { thenLeave: boolean }) {
    setIsSaved(false);
    if (townSearch.needsTowns()) return townSearch.findTowns();
    await form.handleSubmit(async (input) => {
      const problem = await saveProfile("personal-info", input);
      if (problem) return setError("root", { message: problem });
      if (thenLeave) router.push(activityCenterHref);
      else {
        reset(input);
        townSearch.forgetSearch();
        setIsSaved(true);
      }
      // The name is also in the parts of the page that stay.
      router.refresh();
    })();
  }

  return (
    <EditorFrame
      profileHref={activityCenterHref}
      backLabel="Back to Activity Center"
      isDirty={isDirty}
      onSave={() => save({ thenLeave: true })}
    >
      <form
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isBusy) void save({ thenLeave: false });
        }}
        noValidate
        className={cn(panelStyle, "mx-auto max-w-[980px] space-y-6 md:p-8")}
      >
        <header className="space-y-2 border-b pb-6 text-center">
          <h1 className="text-2xl font-semibold md:text-3xl">Personal Info</h1>
          <p className="text-sm text-brand-slate">
            Update your name, contact details and location.
          </p>
          <p className="text-xs text-brand-slate">
            <ShieldCheck
              className="mr-2 inline size-3.5 align-text-bottom"
              aria-hidden="true"
            />
            Your full name, address and contact details are never shown to
            others.
          </p>
        </header>

        <section className="space-y-4">
          <CardHeading icon={UserRound}>1. Name</CardHeading>
          <div className={gridStyle}>
            <StepTextField
              id="preferredName"
              label="Preferred Name"
              maxLength={50}
              autoComplete="nickname"
              error={errors.preferredName?.message}
              {...register("preferredName")}
            />
            <StepSelectField
              id="title"
              label="Title"
              options={titleOptions}
              value={title ?? ""}
              onChange={(value) =>
                setValue("title", value as PersonalInfo["title"], {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              error={errors.title?.message}
            />
            <StepTextField
              id="firstName"
              label="First Name"
              maxLength={50}
              autoComplete="given-name"
              error={errors.firstName?.message}
              {...register("firstName")}
            />
            <StepTextField
              id="lastName"
              label="Last Name"
              maxLength={50}
              autoComplete="family-name"
              error={errors.lastName?.message}
              {...register("lastName")}
            />
          </div>
        </section>

        <section className="space-y-4 border-t pt-6">
          <CardHeading icon={Phone}>2. Contact Details</CardHeading>
          <div className={gridStyle}>
            <StepTextField
              id="phone"
              type="tel"
              label="Phone (Optional)"
              placeholder="e.g. 01234 567890"
              maxLength={20}
              autoComplete="home tel"
              error={errors.phone?.message}
              {...register("phone")}
            />
            <StepTextField
              id="mobile"
              type="tel"
              label="Mobile (Optional)"
              placeholder="e.g. 07123 456789"
              maxLength={20}
              autoComplete="mobile tel"
              error={errors.mobile?.message}
              {...register("mobile")}
            />
          </div>
        </section>

        <section className="space-y-4 border-t pt-6">
          <CardHeading icon={MapPin}>3. Location</CardHeading>
          <div className={gridStyle}>
            <StepTextField
              id="addressLine1"
              label="Address Line 1"
              maxLength={80}
              autoComplete="address-line1"
              error={errors.addressLine1?.message}
              {...register("addressLine1")}
            />
            <StepTextField
              id="addressLine2"
              label="Address Line 2 (Optional)"
              maxLength={80}
              autoComplete="address-line2"
              error={errors.addressLine2?.message}
              {...register("addressLine2")}
            />
            <div className="space-y-2">
              <PostcodeField
                townSearch={townSearch}
                hint="Kept private. Your town comes from it."
                disabled={isBusy}
              />
            </div>
            <TownField
              townSearch={townSearch}
              label="Town"
              hint="Shown on your profile."
              onCounty={(county) =>
                setValue("county", county, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
            <StepTextField
              id="county"
              label="County"
              maxLength={80}
              autoComplete="address-level1"
              error={errors.county?.message}
              {...register("county")}
            />
            <StepSelectField
              id="countryCode"
              label="Country"
              options={countryOptions}
              value={countryCode}
              onChange={(value) =>
                setValue("countryCode", value as PersonalInfo["countryCode"], {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              error={errors.countryCode?.message}
            />
          </div>
        </section>

        {isSaved && !isDirty ? (
          <FormMessage kind="success">Personal info saved.</FormMessage>
        ) : null}
        {errors.root?.message ? (
          <FormMessage kind="error">{errors.root.message}</FormMessage>
        ) : null}
        <div className="flex justify-end border-t pt-5">
          <Button type="submit" disabled={isBusy || !isDirty}>
            {isSubmitting ? "Saving…" : "Save Personal Info"}
          </Button>
        </div>
      </form>
    </EditorFrame>
  );
}
