import { redirect } from "next/navigation";
import { profilePath, requireUser } from "@/lib/session";

/** Sends people to their own profile, for links that cannot know it. */
export default async function MyProfilePage() {
  const user = await requireUser("/member/profile");
  redirect(profilePath(user.id));
}
