"use client";

import { LogIn, LogOut, User, UserPlus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlaceholderLink } from "@/components/placeholder-link";
import { SiteHeaderDropdown } from "@/components/site-header-dropdown";
import { SiteHeaderNotifications } from "@/components/site-header-notifications";
import { resourceLinks, searchLinks } from "@/components/site-links";
import { SiteMobileMenu } from "@/components/site-mobile-menu";
import { Button, buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ghostClass = cn(
  buttonVariants({ variant: "ghost" }),
  "hover:bg-primary-hover hover:text-primary-foreground",
);
const navClass = cn(ghostClass, "justify-start px-3");

/**
 * Shows the links that fit whether someone is signed in. This is only for
 * convenience: every protected page checks again on the server.
 */
export function SiteHeader() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const isSignedIn = Boolean(session);
  const homeHref = session ? `/member/${session.user.id}/activity-center` : "/";

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="w-full bg-primary text-primary-foreground">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link
          href={homeHref}
          className="flex min-w-0 shrink-0 items-center rounded-sm focus-visible:outline-white"
        >
          <Image
            src="/images/site-logo.png"
            alt="TutorSeekers"
            width={1162}
            height={215}
            loading="eager"
            className="block h-10 w-auto sm:h-12 md:h-14 md:translate-y-1"
          />
        </Link>

        <div
          className={cn(
            "hidden items-center gap-4 md:flex",
            // Keeps the space, so nothing jumps once we know.
            isPending && "invisible",
          )}
        >
          {isSignedIn ? (
            <Button
              variant="outline"
              onClick={signOut}
              className="border-border bg-transparent text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
            >
              <LogOut className="mr-2" />
              Sign Out
            </Button>
          ) : (
            <>
              <Link
                href="/become-a-tutor"
                className={cn(buttonVariants(), "border-0")}
              >
                <UserPlus />
                Become a Tutor
              </Link>
              <Link href="/sign-in" className={ghostClass}>
                <LogIn />
                Sign In
              </Link>
              <Link href="/sign-up" className={ghostClass}>
                <User />
                Sign Up
              </Link>
            </>
          )}
        </div>

        <SiteMobileMenu
          isSignedIn={isSignedIn}
          homeHref={homeHref}
          onSignOut={signOut}
        />
      </div>

      <div className="w-full border-t" />

      <div className="mx-auto hidden w-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 md:flex lg:px-8">
        <nav
          className="flex items-center gap-2 py-3"
          aria-label="Primary navigation"
        >
          <Link href={homeHref} className={navClass}>
            Home
          </Link>
          {isSignedIn ? (
            <>
              <SiteHeaderDropdown label="Search" items={searchLinks} />
              <SiteHeaderDropdown label="Services" items={resourceLinks} />
            </>
          ) : (
            <>
              <PlaceholderLink className={navClass}>
                Find a Tutor
              </PlaceholderLink>
              <SiteHeaderDropdown label="Resources" items={resourceLinks} />
            </>
          )}
        </nav>
        {session ? (
          <SiteHeaderNotifications
            key={session.user.id}
            userId={session.user.id}
          />
        ) : null}
      </div>
    </header>
  );
}
