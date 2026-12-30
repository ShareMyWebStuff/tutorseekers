import type { Metadata } from "next";
import { PlacesSearch } from "@/components/places-search";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Nearby places" };

export default async function PlacesPage() {
  await requireUser("/places");
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold">Nearby places</h1>
      <p className="mt-2 mb-8">
        Enter a UK postcode to see the closest towns and villages, up to 15
        miles away.
      </p>
      <PlacesSearch />
    </div>
  );
}
