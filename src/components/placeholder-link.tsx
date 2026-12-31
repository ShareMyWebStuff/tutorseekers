"use client";

import type { ComponentProps } from "react";

/**
 * Looks and behaves like a link but stays on the page. Used for pages that are
 * not built yet: swap it for a Next.js Link when they are.
 */
export function PlaceholderLink({
  onClick,
  children,
  ...props
}: Omit<ComponentProps<"a">, "href">) {
  return (
    <a
      {...props}
      href="#"
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    >
      {children}
    </a>
  );
}
