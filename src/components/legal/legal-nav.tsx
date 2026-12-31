import Link from "next/link";
import { legalDocNames, legalDocs, legalPath } from "@/lib/legal-docs";
import type { LegalDoc } from "@/lib/legal-docs";
import { cn } from "@/lib/utils";

export function LegalNav({ current }: { current: LegalDoc }) {
  return (
    <nav aria-label="Legal documents">
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-primary bg-primary sm:inline-flex">
        {legalDocNames.map((doc) => (
          <li key={doc}>
            <Link
              href={legalPath(doc)}
              aria-current={doc === current ? "page" : undefined}
              className={cn(
                "flex h-10 items-center justify-center px-5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:min-w-28",
                doc === current
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-primary hover:bg-muted",
              )}
            >
              {legalDocs[doc].label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
