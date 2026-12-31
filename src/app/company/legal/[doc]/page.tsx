import type { Metadata } from "next";
import { LegalCookie } from "@/components/legal/legal-cookie";
import { LegalNav } from "@/components/legal/legal-nav";
import { LegalPrivacy } from "@/components/legal/legal-privacy";
import { LegalSafeguarding } from "@/components/legal/legal-safeguarding";
import { LegalTerms } from "@/components/legal/legal-terms";
import { ScrollToTopButton } from "@/components/legal/scroll-to-top-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { legalDocNames, legalDocs, type LegalDoc } from "@/lib/legal-docs";

const documents: Record<LegalDoc, () => React.ReactNode> = {
  terms: LegalTerms,
  privacy: LegalPrivacy,
  cookie: LegalCookie,
  safeguarding: LegalSafeguarding,
};

type Props = { params: Promise<{ doc: string }> };

// Any other name is a 404, so `doc` below is always one of ours.
export const dynamicParams = false;

export function generateStaticParams() {
  return legalDocNames.map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = (await params).doc as LegalDoc;
  return { title: `${legalDocs[doc].title} (draft)` };
}

export default async function LegalPage({ params }: Props) {
  const doc = (await params).doc as LegalDoc;
  const Document = documents[doc];
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
      <LegalNav current={doc} />
      <Alert className="mt-8 border-brand-accent bg-brand-accent-soft">
        <AlertTitle>Draft: not yet approved</AlertTitle>
        <AlertDescription className="text-foreground">
          This wording comes from our earlier site. It must be checked by a
          qualified person before the site opens to the public.
        </AlertDescription>
      </Alert>
      <div className="mt-8 rounded-2xl border bg-card p-6 text-primary shadow-[0_16px_48px_rgba(8,24,35,0.08)] sm:p-8 md:p-10">
        <div className="text-lg leading-relaxed wrap-break-word [&_a]:underline [&_a]:underline-offset-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:pt-6 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:pt-2 [&_h3]:font-bold [&_header]:mb-9 [&_header]:space-y-4 [&_header]:text-center [&_header_p]:text-sm [&_section]:space-y-4 [&_section+section]:mt-4 [&_section>div]:space-y-4 [&_section>div]:sm:pl-6 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
          <Document />
        </div>
        <div className="mt-10 flex justify-center">
          <ScrollToTopButton />
        </div>
      </div>
    </div>
  );
}
