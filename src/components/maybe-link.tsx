import Link from "next/link";
import type { ComponentProps } from "react";
import { PlaceholderLink } from "@/components/placeholder-link";

/** A real link, or a placeholder when there is no page to lead to yet. */
export function MaybeLink({
  href,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { href?: string }) {
  return href ? (
    <Link {...props} href={href} />
  ) : (
    <PlaceholderLink {...props} />
  );
}
