import type { Metadata } from "next";
import { AboutForm } from "@/components/profile/about-form";
import { getOwnProfile } from "@/lib/profile/read";
import {
  profilePath,
  publicProfilePath,
  requireProfileOwner,
} from "@/lib/session";

export const metadata: Metadata = { title: "About You" };

export default async function EditAboutPage({
  params,
}: PageProps<"/member/[userId]/profile/about">) {
  const { id, role } = await requireProfileOwner(
    (await params).userId,
    "about",
  );
  const { about } = await getOwnProfile(id);
  return (
    <AboutForm
      role={role}
      about={{ text: about.text, notes: about.notes }}
      profileHref={profilePath(id)}
      publicHref={publicProfilePath(id)}
    />
  );
}
