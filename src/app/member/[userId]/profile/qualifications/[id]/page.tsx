import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QualificationEditor } from "@/components/profile/qualification-editor";
import { getOwnQualifications } from "@/lib/profile/qualifications";
import { profilePath, requireTutor } from "@/lib/session";

export const metadata: Metadata = { title: "Edit Qualification" };

export default async function EditQualificationPage({
  params,
}: PageProps<"/member/[userId]/profile/qualifications/[id]">) {
  const { userId, id: qualificationId } = await params;
  const { id } = await requireTutor(
    userId,
    `qualifications/${encodeURIComponent(qualificationId)}`,
  );
  const qualification = (await getOwnQualifications(id)).find(
    (each) => each.id === qualificationId,
  );
  if (!qualification) redirect(profilePath(id));
  return (
    <QualificationEditor
      qualification={qualification}
      profileHref={profilePath(id)}
    />
  );
}
