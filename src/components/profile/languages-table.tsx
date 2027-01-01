import type { KnownLanguage } from "@/lib/profile/teaching";
import { ProfileTable } from "./profile-table";

export function LanguagesTable({ languages }: { languages: KnownLanguage[] }) {
  return (
    <ProfileTable
      columns={[
        "Language",
        "Written Proficiency",
        "Spoken Proficiency",
        "Native",
      ]}
      rows={languages.map((language) => ({
        key: language.id,
        cells: [
          language.name,
          language.writtenLevel,
          language.spokenLevel,
          language.isNative ? "Yes" : "No",
        ],
      }))}
    />
  );
}
