import {
  Car,
  GraduationCap,
  House,
  Monitor,
  type LucideIcon,
} from "lucide-react";
import { travelOptions, type TutorOverview } from "@/lib/profile/schema";

export const yesNo = (value: boolean) => (value ? "Yes" : "No");

type Row = { label: string; value: string; icon?: LucideIcon };

export function tutoringFacts(
  profile: Pick<
    TutorOverview,
    "teachesAtHome" | "travelMiles" | "teachesOnline"
  >,
): Row[] {
  return [
    { label: "Home", value: yesNo(profile.teachesAtHome), icon: House },
    {
      label: "Travel",
      value:
        travelOptions.find(({ miles }) => miles === profile.travelMiles)
          ?.label ?? "-",
      icon: Car,
    },
    { label: "Online", value: yesNo(profile.teachesOnline), icon: Monitor },
  ];
}

export function studyFacts(
  profile: Pick<
    TutorOverview,
    "qualifiedTeacher" | "inEducation" | "hasDegree"
  >,
): Row[] {
  return [
    {
      label: "Teacher",
      value: yesNo(profile.qualifiedTeacher),
      icon: GraduationCap,
    },
    {
      label: "Student",
      value: yesNo(profile.inEducation),
      icon: GraduationCap,
    },
    { label: "Degree", value: yesNo(profile.hasDegree), icon: GraduationCap },
  ];
}

export function Facts({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="divide-y">
        {rows.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 py-2"
          >
            <dt className="flex items-center gap-2 text-xs tracking-wide text-brand-slate uppercase">
              {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
              {label}
            </dt>
            <dd className="text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
