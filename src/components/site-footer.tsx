import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/safeguarding", label: "Safeguarding policy" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy notice" },
];

export function SiteFooter() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-[1fr_auto] md:items-center">
        <Image
          src="/images/logo.png"
          alt="TutorSeekers"
          width={640}
          height={118}
          className="h-auto w-44"
        />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex h-11 items-center underline-offset-4 hover:underline focus-visible:outline-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="text-sm text-sky-light md:col-span-2">
          Place and postcode data from{" "}
          <a
            href="https://www.geonames.org/"
            className="underline underline-offset-4"
          >
            GeoNames
          </a>
          , used under the{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            className="underline underline-offset-4"
          >
            Creative Commons Attribution 4.0 licence
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
