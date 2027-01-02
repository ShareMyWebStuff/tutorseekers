"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { MaybeLink } from "@/components/maybe-link";
import type { SiteLink } from "@/components/site-links";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Opens on hover, focus or a tap. */
export function SiteHeaderDropdown({
  label,
  items,
}: {
  label: string;
  items: SiteLink[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={close}
      onFocus={() => setIsOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <Button
        variant="ghost"
        className="px-3 hover:bg-primary-hover hover:text-primary-foreground focus-visible:bg-primary-hover aria-expanded:bg-primary-hover aria-expanded:text-primary-foreground"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        {label}
        <ChevronDown
          className={cn(
            "ml-1 transition-transform duration-150",
            isOpen && "rotate-180",
          )}
        />
      </Button>
      <ul
        className={cn(
          "absolute top-full left-0 z-50 min-w-52 rounded-xl border bg-white p-1 shadow-lg transition-all duration-150",
          isOpen ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        {items.map(({ label, href }) => (
          <li key={label}>
            <MaybeLink
              href={href}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-brand-teal/8 hover:text-brand-teal focus:bg-brand-teal/8 focus:outline-none"
              onClick={close}
            >
              {label}
            </MaybeLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
