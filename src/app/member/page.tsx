import { redirect } from "next/navigation";
import { activityCenterPath, requireUser } from "@/lib/session";

/** Sends people to their own activity center, for links that cannot know it. */
export default async function MemberPage() {
  const user = await requireUser("/member");
  redirect(activityCenterPath(user.id));
}
