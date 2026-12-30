import Image from "next/image";
import Link from "next/link";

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
            className="h-auto w-36 sm:w-52"
          />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/sign-in"
            className="flex h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-white/10 focus-visible:outline-white"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="flex h-11 items-center rounded-md bg-gold px-3 text-sm font-semibold text-navy-dark hover:bg-white focus-visible:outline-white sm:px-4"
          >
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  );
}
