import {
  Atom,
  BookOpenText,
  BriefcaseBusiness,
  Calculator,
  CodeXml,
  Dna,
  FlaskConical,
  GraduationCap,
  Landmark,
  Languages,
  Microscope,
  Music,
  Palette,
  type LucideIcon,
} from "lucide-react";
import { subjectFamily, type SubjectFamily } from "@/lib/subjects";

const icons: Record<SubjectFamily, LucideIcon> = {
  maths: Calculator,
  english: BookOpenText,
  biology: Dna,
  chemistry: FlaskConical,
  physics: Atom,
  science: Microscope,
  computing: CodeXml,
  languages: Languages,
  humanities: Landmark,
  business: BriefcaseBusiness,
  music: Music,
  art: Palette,
  other: GraduationCap,
};

export function SubjectIcon({ subject }: { subject: string }) {
  const Icon = icons[subjectFamily(subject)];
  return (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-[#b9d8d5] bg-[#e8f7f5] text-brand-teal-dark">
      <Icon className="size-6" aria-hidden="true" />
    </span>
  );
}
