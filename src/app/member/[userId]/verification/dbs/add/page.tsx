import type { Metadata } from "next";
import { FormMessage } from "@/components/form/form-message";
import { PageFrame } from "@/components/profile/page-frame";
import { DbsForm } from "@/components/verification/dbs-form";
import { fileStore } from "@/lib/files/store";
import { requireVerification, verificationPath } from "@/lib/session";

export const metadata: Metadata = { title: "Add a DBS Certificate" };

export default async function AddDbsPage({
  params,
}: PageProps<"/member/[userId]/verification/dbs/add">) {
  const { id } = await requireVerification((await params).userId, "dbs/add");
  const listHref = verificationPath(id, "dbs");
  return (
    <PageFrame
      back={{ label: "Back to DBS Certificates", href: listHref }}
      title="Upload DBS Certificate"
      intro="Enter the details of your DBS certificate and upload all of its pages so we can review it."
    >
      {fileStore() ? (
        <DbsForm listHref={listHref} />
      ) : (
        <FormMessage kind="error">
          Certificates cannot be added yet. Please try again later.
        </FormMessage>
      )}
    </PageFrame>
  );
}
