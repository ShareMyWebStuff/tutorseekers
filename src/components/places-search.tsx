"use client";

import { useState } from "react";
import { TextField } from "@/components/form/fields";
import { FormMessage } from "@/components/form/form-message";
import { GeonamesCredit } from "@/components/geonames-credit";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requestPlaces, type SearchResult } from "@/lib/geography/client";

export function PlacesSearch() {
  const [result, setResult] = useState<SearchResult>();
  const [loading, setLoading] = useState(false);

  async function search(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const postcode = new FormData(event.currentTarget).get("postcode");
    setLoading(true);
    setResult(undefined);
    setResult(
      String(postcode).trim()
        ? await requestPlaces("/api/places", String(postcode))
        : { status: "problem", message: "Please enter a postcode." },
    );
    setLoading(false);
  }

  const error = result?.status === "problem" ? result.message : undefined;
  return (
    <>
      <form method="post" onSubmit={search} noValidate className="max-w-sm">
        <TextField
          id="postcode"
          name="postcode"
          label="Postcode"
          hint="All or part of it, such as M20 2RN or M20"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={20}
          error={error}
        />
        <Button type="submit" disabled={loading} className="mt-4">
          {loading ? "Searching…" : "Search"}
        </Button>
      </form>
      <div className="mt-8" aria-live="polite" aria-busy={loading}>
        {loading ? <Loading /> : null}
        {result?.status === "failed" ? (
          <FormMessage kind="error">{result.message}</FormMessage>
        ) : null}
        {result?.status === "found" ? <Results result={result} /> : null}
      </div>
      <GeonamesCredit className="mt-10" />
    </>
  );
}

function Loading() {
  return (
    <div className="grid gap-3">
      <span className="sr-only">Searching</span>
      {[1, 2, 3, 4].map((row) => (
        <Skeleton key={row} className="h-12" />
      ))}
    </div>
  );
}

function Results({
  result: { matched, approximate, places },
}: {
  result: Extract<SearchResult, { status: "found" }>;
}) {
  return (
    <>
      <h2 className="text-xl font-bold">
        {places.length === 0
          ? `No places within 15 miles of ${matched}`
          : `Places near ${matched}`}
      </h2>
      {approximate ? (
        <p className="mt-3 border-l-4 border-brand-accent bg-brand-accent-soft px-4 py-3">
          We do not have that exact postcode, so these distances are
          approximate. They are measured from the middle of {matched}.
        </p>
      ) : null}
      {places.length === 0 ? (
        <p className="mt-2">Try a different postcode.</p>
      ) : (
        <>
          <p className="mt-1 text-muted-foreground">
            {places.length === 50
              ? "The 50 closest towns and villages"
              : "Towns and villages within 15 miles, closest first"}
          </p>
          <table className="mt-4 w-full text-left">
            <thead>
              <tr className="border-b text-sm text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Place
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  County
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Distance
                </th>
              </tr>
            </thead>
            <tbody>
              {places.map((place) => (
                <tr key={place.geonameId} className="border-b">
                  <th scope="row" className="py-3 pr-3 font-medium">
                    {place.label}
                  </th>
                  <td className="py-3 pr-3">{place.county ?? "–"}</td>
                  <td className="py-3 text-right whitespace-nowrap tabular-nums">
                    {place.miles.toFixed(1)} miles
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
