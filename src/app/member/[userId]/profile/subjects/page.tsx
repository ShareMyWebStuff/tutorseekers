import type { Metadata } from "next";
import { SubjectsEditor } from "@/components/profile/subjects-editor";
import { subjectCatalogue } from "@/db/subjects";
import { getTaughtSubjects } from "@/lib/profile/teaching";
import { profilePath, requireTutor } from "@/lib/session";

export const metadata: Metadata = { title: "Subjects" };

export default async function EditSubjectsPage({
  params,
}: PageProps<"/member/[userId]/profile/subjects">) {
  const { id } = await requireTutor((await params).userId, "subjects");
  const [taught, catalogue] = await Promise.all([
    getTaughtSubjects(id),
    subjectCatalogue(),
  ]);
  return (
    <SubjectsEditor
      taught={taught}
      catalogue={catalogue}
      profileHref={profilePath(id)}
    />
  );
}
