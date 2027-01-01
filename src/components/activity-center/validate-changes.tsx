import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const columns = [
  [
    "Profile photo",
    "Add Subject",
    "Certificate",
    "Auth Photo",
    "Profile photo versus ID",
  ],
  [
    "Profile video",
    "Profile titles",
    "Knowledge images",
    "DBS",
    "Proof of Address",
  ],
  [
    "Group name",
    "About section",
    "Knowledge courses",
    "Proof of ID",
    "References",
  ],
];

/**
 * For admins. Nothing can be uploaded yet, so there is never anything to
 * verify and, as on the original, every button is switched off.
 */
export function ValidateChanges() {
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
        {columns.map((labels) => (
          <ul key={labels[0]} className="space-y-2">
            {labels.map((label) => (
              <li
                key={label}
                className="flex items-center justify-between gap-3 rounded-md border bg-white px-3 py-2 text-sm font-medium"
              >
                {label}
                <Button
                  variant="outline"
                  size="sm"
                  disabled
                  aria-label={`Verify ${label}`}
                  className="border-[#c6d0da] bg-background text-[#1c4966]"
                >
                  Verify
                </Button>
              </li>
            ))}
          </ul>
        ))}
      </CardContent>
    </Card>
  );
}
