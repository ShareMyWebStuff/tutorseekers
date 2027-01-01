import type { Metadata } from "next";
import { LanguagesEditor } from "@/components/profile/languages-editor";
import { getKnownLanguages, languageChoices } from "@/lib/profile/teaching";
import { profilePath, requireTutor } from "@/lib/session";

export const metadata: Metadata = { title: "Languages" };

export default async function EditLanguagesPage({
  params,
}: PageProps<"/member/[userId]/profile/languages">) {
  const { id } = await requireTutor((await params).userId, "languages");
  const [known, choices] = await Promise.all([
    getKnownLanguages(id),
    languageChoices(),
  ]);
  return (
    <LanguagesEditor known={known} {...choices} profileHref={profilePath(id)} />
  );
}
