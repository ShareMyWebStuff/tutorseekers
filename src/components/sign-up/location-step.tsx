import { useWatch } from "react-hook-form";
import { SelectField, TextField } from "@/components/form/fields";
import { FormMessage } from "@/components/form/form-message";
import { GeonamesCredit } from "@/components/geonames-credit";
import { Button } from "@/components/ui/button";
import { requestPlaces, type SearchResult } from "@/lib/geography/client";
import { formatFullPostcode } from "@/lib/geography/postcode";
import { countries } from "@/lib/sign-up/schema";
import type { StepProps } from "./form-values";

/** The answer for the postcode in the box, or null before one is looked up. */
export type TownSearch = SearchResult | "searching" | null;

export function LocationStep({
  form,
  isTutor,
  search,
  onSearch,
}: StepProps & {
  search: TownSearch;
  onSearch: (search: TownSearch) => void;
}) {
  const { register, setValue, getValues, clearErrors } = form;
  const { errors } = form.formState;
  const placeId = useWatch({ control: form.control, name: "placeId" });
  const done = search !== null && search !== "searching";
  const towns = done && search.status === "found" ? search.places : [];

  function forgetTown() {
    setValue("placeId", null);
    setValue("town", "");
    onSearch(null);
  }

  function chooseTown(id: string) {
    const town = towns.find((place) => String(place.geonameId) === id);
    setValue("placeId", town?.geonameId ?? null);
    setValue("town", town?.label ?? "");
    if (town) clearErrors("town");
    if (town?.county && !getValues("county")) {
      setValue("county", town.county);
      clearErrors("county");
    }
  }

  return (
    <>
      {isTutor ? (
        <>
          <TextField
            id="addressLine1"
            label="Address line 1"
            autoComplete="address-line1"
            error={errors.addressLine1?.message}
            {...register("addressLine1")}
          />
          <TextField
            id="addressLine2"
            label="Address line 2"
            optional
            autoComplete="address-line2"
            error={errors.addressLine2?.message}
            {...register("addressLine2")}
          />
        </>
      ) : null}
      <TextField
        id="postcode"
        label="Postcode"
        hint="Kept private. Other people only ever see your town."
        autoComplete="postal-code"
        autoCapitalize="characters"
        error={errors.postcode?.message}
        {...register("postcode", { onChange: forgetTown })}
      />
      <Button
        type="button"
        variant="secondary"
        disabled={search === "searching"}
        onClick={() => findTowns({ form, onSearch })}
      >
        {search === "searching" ? "Finding towns…" : "Find my town"}
      </Button>

      {towns.length > 0 ? (
        <SelectField
          id="town"
          label="Town or village"
          hint="The closest are first"
          error={errors.town?.message}
          value={placeId ?? ""}
          onChange={(event) => chooseTown(event.target.value)}
        >
          <option value="">Please choose</option>
          {towns.map((place) => (
            <option key={place.geonameId} value={place.geonameId}>
              {place.label}
            </option>
          ))}
        </SelectField>
      ) : done ? (
        <>
          <FormMessage kind="error">
            We could not list the towns near that postcode. Please check the
            postcode, or type your town below.
          </FormMessage>
          <TextField
            id="town"
            label="Town or village"
            autoComplete="address-level2"
            error={errors.town?.message}
            {...register("town")}
          />
        </>
      ) : null}

      {isTutor ? (
        <>
          <TextField
            id="county"
            label="County"
            autoComplete="address-level1"
            error={errors.county?.message}
            {...register("county")}
          />
          <SelectField
            id="countryCode"
            label="Country"
            autoComplete="country"
            error={errors.countryCode?.message}
            {...register("countryCode")}
          >
            {Object.entries(countries).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </SelectField>
        </>
      ) : null}
      <GeonamesCredit />
    </>
  );
}

/** Looks up the towns near the postcode in the form. */
export async function findTowns({
  form,
  onSearch,
}: Pick<StepProps, "form"> & {
  onSearch: (search: TownSearch) => void;
}): Promise<void> {
  const postcode = formatFullPostcode(form.getValues("postcode"));
  if (!postcode) {
    form.setError(
      "postcode",
      { message: "Enter your full postcode, such as M20 2RN" },
      { shouldFocus: true },
    );
    return;
  }
  form.setValue("postcode", postcode);
  form.setValue("placeId", null);
  form.setValue("town", "");
  form.clearErrors(["postcode", "town"]);
  onSearch("searching");
  const result = await requestPlaces("/api/sign-up/places", postcode);
  // Ignore an answer that arrives after the postcode has been changed.
  if (form.getValues("postcode") === postcode) onSearch(result);
}
