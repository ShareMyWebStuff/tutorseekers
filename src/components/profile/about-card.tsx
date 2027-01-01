import { UserRound } from "lucide-react";
import type { OwnProfile } from "@/lib/profile/read";
import type { AboutField } from "@/lib/profile/schema";
import { SectionCard, StatusBadge } from "./cards";

const teachingFields: { field: AboutField; label: string }[] = [
  { field: "experience", label: "Teaching Experience" },
  { field: "methods", label: "Teaching Methods" },
];
const allFields = [
  { field: "aboutYou" as const, label: "About You" },
  ...teachingFields,
];

/** For tutors and admins. Only a tutor has the teaching parts. */
export function AboutCard({
  about,
  isTutor,
  href,
}: {
  about: OwnProfile["about"];
  isTutor: boolean;
  href: string;
}) {
  const rejected = allFields.filter(({ field }) => about.notes[field]);
  const isBlank = isTutor ? about.status === "empty" : !about.text.aboutYou;
  const textStyle = "text-sm leading-6 break-words whitespace-pre-wrap";
  return (
    <SectionCard
      title="About You"
      icon={UserRound}
      badge={isTutor ? <StatusBadge status={about.status} /> : null}
      action={{ label: "Edit", href }}
    >
      <div className="space-y-3">
        {isBlank ? (
          <p className="text-sm text-brand-slate">
            No about information has been entered.
          </p>
        ) : null}
        {about.text.aboutYou ? (
          <p className={textStyle}>{about.text.aboutYou}</p>
        ) : null}
        {isTutor
          ? teachingFields.map(({ field, label }) =>
              about.text[field] ? (
                <div key={field} className="space-y-1">
                  <h3 className="text-sm font-semibold">{label}</h3>
                  <p className={textStyle}>{about.text[field]}</p>
                </div>
              ) : null,
            )
          : null}
        {isTutor && rejected.length > 0 ? (
          <p className="text-xs text-brand-slate">
            Some fields were rejected - see details in Edit. (
            {rejected.map(({ label }) => label).join(", ")})
          </p>
        ) : null}
      </div>
    </SectionCard>
  );
}
