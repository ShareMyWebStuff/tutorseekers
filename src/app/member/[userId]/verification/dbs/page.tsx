import type { Metadata } from "next";
import { PageFrame } from "@/components/profile/page-frame";
import { DbsList } from "@/components/verification/dbs-list";
import { getOwnDbs } from "@/lib/profile/dbs";
import { requireVerification, verificationPath } from "@/lib/session";

export const metadata: Metadata = { title: "DBS Certificates" };

export default async function DbsPage({
  params,
}: PageProps<"/member/[userId]/verification/dbs">) {
  const { id } = await requireVerification((await params).userId, "dbs");
  return (
    <PageFrame
      back={{ label: "Back to Verification", href: verificationPath(id) }}
      title="DBS (Disclosure and Barring Service)"
      intro="Help build trust with families by uploading your DBS certificate. Your profile then says that your DBS is verified."
    >
      <DbsList
        certificates={await getOwnDbs(id)}
        addHref={verificationPath(id, "dbs/add")}
      />
    </PageFrame>
  );
}
