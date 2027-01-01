import type { Metadata } from "next";
import { AvailabilityEditor } from "@/components/availability/availability-editor";
import { PageFrame } from "@/components/profile/page-frame";
import { ukToday } from "@/lib/availability";
import { getAvailability } from "@/lib/profile/availability";
import { activityCenterPath, profilePath, requireTutor } from "@/lib/session";

export const metadata: Metadata = { title: "Tutoring Availability" };

export default async function AvailabilityPage({
  params,
  searchParams,
}: PageProps<"/member/[userId]/profile/availability">) {
  const { id } = await requireTutor((await params).userId, "availability");
  const isFromActivityCenter = (await searchParams).from === "activity-center";
  return (
    <PageFrame
      back={
        isFromActivityCenter
          ? { label: "Back to Activity Center", href: activityCenterPath(id) }
          : { label: "Back to Profile", href: profilePath(id) }
      }
      title="Tutoring Availability"
      intro="Add the times you are available for tutoring, in UK time. Choose whether students can request a booking or message you first."
    >
      <AvailabilityEditor
        availability={await getAvailability(id)}
        today={ukToday()}
      />
    </PageFrame>
  );
}
