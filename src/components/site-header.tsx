import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "./site-nav";

export function SiteHeader() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="rounded-sm focus-visible:outline-white">
          <Image
            src="/images/logo.png"
            alt="TutorSeekers home"
            width={640}
            height={118}
            loading="eager"
            className="h-auto w-32 sm:w-52"
          />
        </Link>
        <SiteNav />
      </div>
    </header>
  );
}
