import type { Metadata } from "next";
import { QualificationEditor } from "@/components/profile/qualification-editor";
import { profilePath, requireTutor } from "@/lib/session";

export const metadata: Metadata = { title: "Add a Qualification" };

export default async function AddQualificationPage({
  params,
}: PageProps<"/member/[userId]/profile/qualifications/add">) {
  const { id } = await requireTutor(
    (await params).userId,
    "qualifications/add",
  );
  return <QualificationEditor profileHref={profilePath(id)} />;
}
