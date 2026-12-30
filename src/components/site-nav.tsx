"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const item =
  "flex h-11 items-center rounded-md px-1.5 text-sm font-medium whitespace-nowrap hover:bg-white/10 focus-visible:outline-white sm:px-3";

/**
 * Shows the links that fit whether someone is signed in. This is only for
 * convenience: every protected page checks again on the server.
 */
export function SiteNav() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex items-center sm:gap-2",
        // Keeps the space, so nothing jumps once we know.
        isPending && "invisible",
      )}
    >
      {session ? (
        <>
          <Link href="/places" className={item}>
            Places
          </Link>
          <Link href="/dashboard" className={item}>
            Dashboard
          </Link>
          <button type="button" onClick={signOut} className={item}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <Link href="/sign-in" className={item}>
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="flex h-11 items-center rounded-md bg-gold px-3 text-sm font-semibold text-navy-dark hover:bg-white focus-visible:outline-white sm:px-4"
          >
            Sign up
          </Link>
        </>
      )}
    </nav>
  );
}
