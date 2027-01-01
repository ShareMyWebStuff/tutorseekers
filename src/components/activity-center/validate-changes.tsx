import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { checkPath, type CheckName } from "@/lib/admin/check-types";
import { getCheckCounts } from "@/lib/admin/checks";

/** As on the original. Those without a `check` cannot be submitted yet. */
const columns: { label: string; check?: CheckName }[][] = [
  [
    { label: "Profile photo", check: "photo" },
    { label: "Add Subject" },
    { label: "Certificate", check: "qualification" },
    { label: "Auth Photo" },
    { label: "Profile photo versus ID" },
  ],
  [
    { label: "Profile video", check: "video" },
    { label: "Profile titles", check: "title" },
    { label: "Knowledge images" },
    { label: "DBS", check: "dbs" },
    { label: "Proof of Address" },
  ],
  [
    { label: "Group name" },
    { label: "About section", check: "about" },
    { label: "Knowledge courses" },
    { label: "Proof of ID" },
    { label: "References" },
  ],
];

const buttonStyle = "border-[#c6d0da] bg-background text-[#1c4966]";

/** For admins: how much is waiting, with links to check it. */
export async function ValidateChanges() {
  const counts = await getCheckCounts();
  return (
    <Card className="bg-[#f8fafc] text-[#1c4966] shadow-sm">
      <CardHeader className="pb-3">
        <h2 className="flex items-center gap-2 text-2xl leading-none font-semibold tracking-tight">
          <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
          Validate Changes
        </h2>
        <p className="text-sm text-muted-foreground">
          Below we can validate any changes a user has uploaded into the system.
        </p>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {columns.map((column) => (
          <ul key={column[0].label} className="space-y-2">
            {column.map(({ label, check }) => {
              const count = check ? counts[check] : 0;
              return (
                <li
                  key={label}
                  className="flex items-center justify-between gap-3 rounded-md border bg-white px-3 py-2 text-sm font-medium"
                >
                  {label}
                  {check && count > 0 ? (
                    <Link
                      href={checkPath(check)}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: `relative ${buttonStyle}`,
                      })}
                    >
                      Verify
                      <span className="sr-only">{` ${label}, `}</span>
                      <span className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">
                        {count}
                      </span>
                      <span className="sr-only"> waiting</span>
                    </Link>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled
                      aria-label={`Verify ${label}`}
                      className={buttonStyle}
                    >
                      Verify
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        ))}
      </CardContent>
    </Card>
  );
}
