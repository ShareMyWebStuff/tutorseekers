"use client";

import {
  ChevronDown,
  ChevronRight,
  LogIn,
  LogOut,
  Menu,
  User,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { MaybeLink } from "@/components/maybe-link";
import {
  resourceLinks,
  searchLinks,
  type SiteLink,
} from "@/components/site-links";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { TUTOR_SEARCH_PATH } from "@/lib/search/criteria";
import { cn } from "@/lib/utils";

const outlineClass =
  "border-border bg-transparent text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground aria-expanded:bg-primary-hover";
const ghostClass = cn(
  buttonVariants({ variant: "ghost" }),
  "w-full justify-start hover:bg-primary-hover hover:text-primary-foreground",
);
const itemClass = "block rounded-md px-2 py-2 hover:bg-primary-hover";

export function SiteMobileMenu({
  isSignedIn,
  homeHref,
  onSignOut,
}: {
  isSignedIn: boolean;
  homeHref: string;
  onSignOut: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              className={cn("size-10", outlineClass)}
              aria-label="Open menu"
            />
          }
        >
          <Menu className="size-5" />
        </SheetTrigger>
        <SheetContent className="w-[320px] max-w-[90vw] bg-primary text-primary-foreground">
          <SheetTitle>Menu</SheetTitle>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              {isSignedIn ? (
                <Button
                  variant="outline"
                  className={cn("w-full justify-start", outlineClass)}
                  onClick={() => {
                    close();
                    onSignOut();
                  }}
                >
                  <LogOut className="mr-2" />
                  Sign Out
                </Button>
              ) : (
                <>
                  <Link
                    href="/become-a-tutor"
                    className={cn(
                      buttonVariants(),
                      "w-full justify-start border-0",
                    )}
                    onClick={close}
                  >
                    <UserPlus />
                    Become a Tutor
                  </Link>
                  <Link href="/sign-in" className={ghostClass} onClick={close}>
                    <LogIn />
                    Sign In
                  </Link>
                  <Link href="/sign-up" className={ghostClass} onClick={close}>
                    <User />
                    Sign Up
                  </Link>
                </>
              )}
            </div>

            <div className="h-px w-full bg-primary-foreground/15" />

            <nav className="space-y-2" aria-label="Primary navigation">
              <Link href={homeHref} onClick={close} className={itemClass}>
                Home
              </Link>
              {isSignedIn ? (
                <Section label="Search" items={searchLinks} onChoose={close} />
              ) : (
                <Link
                  href={TUTOR_SEARCH_PATH}
                  onClick={close}
                  className={itemClass}
                >
                  Find a Tutor
                </Link>
              )}
              <Section
                label={isSignedIn ? "Services" : "Resources"}
                items={resourceLinks}
                onChoose={close}
              />
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Section({
  label,
  items,
  onChoose,
}: {
  label: string;
  items: SiteLink[];
  onChoose: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = isOpen ? ChevronDown : ChevronRight;
  return (
    <div>
      <button
        type="button"
        className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left hover:bg-primary-hover"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {label}
        <Icon className="size-4" />
      </button>
      {isOpen ? (
        <div className="mt-1 ml-3 space-y-1 border-l pl-3">
          {items.map(({ label, href }) => (
            <MaybeLink
              key={label}
              href={href}
              onClick={onChoose}
              className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
            >
              {label}
            </MaybeLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}
