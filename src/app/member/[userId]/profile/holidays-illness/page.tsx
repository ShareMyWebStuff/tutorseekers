import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TimeOffEditor } from "@/components/availability/time-off-editor";
import { PageFrame } from "@/components/profile/page-frame";
import { ukToday } from "@/lib/availability";
import { getTimeOff } from "@/lib/profile/availability";
import { lessonRoles } from "@/lib/roles";
import {
  activityCenterPath,
  profilePath,
  requireProfileOwner,
} from "@/lib/session";

export const metadata: Metadata = { title: "Holidays / Illness" };

export default async function HolidaysIllnessPage({
  params,
}: PageProps<"/member/[userId]/profile/holidays-illness">) {
  const { id, role } = await requireProfileOwner(
    (await params).userId,
    "holidays-illness",
  );
  if (!lessonRoles.includes(role)) redirect(profilePath(id));
  return (
    <PageFrame
      back={{ label: "Back to Activity Center", href: activityCenterPath(id) }}
      title="Holidays / Illness"
      intro="Block dates and times when you are unavailable, such as holidays, sickness, or other time away."
    >
      <TimeOffEditor
        timeOff={await getTimeOff(id)}
        today={ukToday()}
        isTutor={role === "tutor"}
      />
    </PageFrame>
  );
}
