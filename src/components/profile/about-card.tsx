import { UserRound } from "lucide-react";
import type { OwnProfile } from "@/lib/profile/read";
import type { AboutField, AboutText } from "@/lib/profile/schema";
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
        <AboutWords text={about.text} isTutor={isTutor} />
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

/** Leaves out the parts that are empty. */
export function AboutWords({
  text,
  isTutor,
}: {
  text: AboutText;
  isTutor: boolean;
}) {
  const textStyle = "text-sm leading-6 wrap-anywhere whitespace-pre-wrap";
  return (
    <>
      {text.aboutYou ? <p className={textStyle}>{text.aboutYou}</p> : null}
      {isTutor
        ? teachingFields.map(({ field, label }) =>
            text[field] ? (
              <div key={field} className="space-y-1">
                <h3 className="text-sm font-semibold">{label}</h3>
                <p className={textStyle}>{text[field]}</p>
              </div>
            ) : null,
          )
        : null}
    </>
  );
}
