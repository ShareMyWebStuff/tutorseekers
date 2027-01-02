"use client";

import { useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import {
  StepSelectField,
  StepTextField,
} from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { requestPlaces, type SearchResult } from "@/lib/geography/client";
import { formatFullPostcode } from "@/lib/geography/postcode";

/** The part of a form that these fields change. */
type TownValues = { postcode: string; placeId: number | null; town: string };

/** Changing where someone lives: a postcode, then a town near it. */
export function useTownSearch<T extends TownValues, Context, Output>(
  wholeForm: UseFormReturn<T, Context, Output>,
) {
  const form = wholeForm as unknown as UseFormReturn<TownValues>;
  const { setValue, getValues, setError, clearErrors } = form;
  const [search, setSearch] = useState<SearchResult | "searching" | null>(null);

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

  return {
    form,
    search,
    setTown,
    findTowns,
    isSearching: search === "searching",
    /** After a new postcode, the first press of Save lists the towns. */
    needsTowns: () => search === null && !getValues("town"),
    forgetSearch: () => setSearch(null),
  };
}
export type TownSearch = ReturnType<typeof useTownSearch>;

export function PostcodeField({
  townSearch: { form, isSearching, setTown, forgetSearch, findTowns },
  hint,
  disabled,
}: {
  townSearch: TownSearch;
  hint: string;
  disabled: boolean;
}) {
  return (
    <>
      <StepTextField
        id="postcode"
        label="Postcode"
        hint={hint}
        maxLength={11}
        autoComplete="postal-code"
        autoCapitalize="characters"
        readOnly={isSearching}
        error={form.formState.errors.postcode?.message}
        {...form.register("postcode", {
          onChange: () => {
            setTown(null, "");
            forgetSearch();
          },
        })}
      />
      <Button
        type="button"
        variant="outline"
        className="w-full border-border text-brand-teal-dark"
        disabled={disabled}
        onClick={findTowns}
      >
        {isSearching ? "Finding towns…" : "Find my town"}
      </Button>
    </>
  );
}

export function TownField({
  townSearch: { form, search, isSearching, setTown },
  label,
  hint,
  onCounty,
}: {
  townSearch: TownSearch;
  label: string;
  /** Shown beside the list of towns. */
  hint?: string;
  /** Called with the chosen town's county. */
  onCounty?: (county: string) => void;
}) {
  const placeId = useWatch({ control: form.control, name: "placeId" });
  const error = form.formState.errors.town?.message;
  const isWaiting = search === null || isSearching;
  const towns =
    search !== null && search !== "searching" && search.status === "found"
      ? search.places
      : [];

  if (towns.length === 0) {
    return (
      <StepTextField
        id="town"
        label={label}
        hint={
          isWaiting
            ? "To change it, use Find my town."
            : "We could not list the towns near that postcode. Please check the postcode, or type your town here."
        }
        readOnly={isWaiting}
        maxLength={80}
        error={error}
        {...form.register("town")}
      />
    );
  }
  return (
    <StepSelectField
      id="town"
      label={label}
      hint={hint}
      options={towns.map((place) => ({
        value: String(place.geonameId),
        label: place.label,
      }))}
      value={String(placeId ?? "")}
      onChange={(id) => {
        const town = towns.find((place) => String(place.geonameId) === id);
        setTown(town?.geonameId ?? null, town?.label ?? "");
        if (town) form.clearErrors("town");
        if (town?.county) onCounty?.(town.county);
      }}
      error={error}
    />
  );
}
