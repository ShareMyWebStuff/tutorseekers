import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { ChangeEmailForm } from "@/components/auth/change-email-form";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import { places, profiles } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { accountTypes } from "@/lib/sign-up/schema";

export const metadata: Metadata = { title: "Dashboard" };

const roleNames = { admin: "Administrator", ...accountTypes };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const [profile] = await db
    .select({
      town: profiles.town,
      county: profiles.county,
      placeLabel: places.label,
      placeCounty: places.admin2Name,
    })
    .from(profiles)
    .leftJoin(places, eq(places.geonameId, profiles.placeId))
    .where(eq(profiles.userId, user.id));

  const town = profile?.placeLabel ?? profile?.town;
  const county = profile?.county ?? profile?.placeCounty;
  // Some labels already show the county, such as "Newport ( Essex )".
  const location =
    town && county && !town.includes(county) ? `${town}, ${county}` : town;
  const details = [
    { term: "Name", value: user.name },
    { term: "Account type", value: roleNames[user.role] },
    {
      term: "Location",
      value: location ?? "Not set",
    },
    { term: "Email address", value: user.email },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold">Hello, {user.name}</h1>
      <dl className="mt-8 divide-y rounded-lg border">
        {details.map(({ term, value }) => (
          <div key={term} className="gap-4 px-4 py-4 sm:flex sm:px-6">
            <dt className="text-muted-foreground sm:w-40">{term}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/places" className={buttonVariants({ className: "mt-6" })}>
        Find nearby places
      </Link>
      <section className="mt-12 max-w-md">
        <h2 className="text-xl font-bold">Change your email address</h2>
        <p className="mt-2 mb-5 text-muted-foreground">
          We will ask you to confirm from both your old and new addresses.
        </p>
        <ChangeEmailForm currentEmail={user.email} />
      </section>
    </div>
  );
}
