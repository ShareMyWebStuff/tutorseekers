import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckQueue } from "@/components/admin/check-queue";
import { PageFrame } from "@/components/profile/page-frame";
import { checkNames, checkTitles } from "@/lib/admin/check-types";
import { getWaiting } from "@/lib/admin/checks";
import { activityCenterPath, requireAdmin } from "@/lib/session";

type Props = PageProps<"/admin/verify/[check]">;

const findCheck = async ({ params }: Props) => {
  const { check } = await params;
  return checkNames.find((name) => name === check);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const check = await findCheck(props);
  return check ? { title: `Check ${checkTitles[check]}` } : {};
}

/** Where admins approve things before other people see them. */
export default async function CheckPage(props: Props) {
  const { id } = await requireAdmin();
  const check = await findCheck(props);
  if (!check) notFound();
  return (
    <PageFrame
      back={{ label: "Back to Activity Center", href: activityCenterPath(id) }}
      title={`Check ${checkTitles[check]}`}
      intro="Approve each one, or send it back saying what needs to change. We tell its owner either way."
    >
      <CheckQueue check={check} items={await getWaiting(check)} />
    </PageFrame>
  );
}
