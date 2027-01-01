import {
  BookOpenText,
  CreditCard,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  MonitorSmartphone,
  PenTool,
  ReceiptPoundSterling,
  ShieldEllipsis,
  Video,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { SectionHeading } from "@/components/landing/section-heading";
import {
  tutorAdminFeaturesCopy,
  tutorMonetisationCopy,
  tutorOnlineFeaturesCopy,
} from "@/lib/landing/tutor-copy";
import { cn } from "@/lib/utils";

const monetisationIcons = [CreditCard, CreditCard, GraduationCap, BookOpenText];
const adminIcons = [
  WalletCards,
  ReceiptPoundSterling,
  FileSpreadsheet,
  FolderKanban,
];
const onlineIcons = [MonitorSmartphone, PenTool, ShieldEllipsis, Video];

export function TutorMonetisationSection() {
  return (
    <FeatureSection
      copy={tutorMonetisationCopy}
      icons={monetisationIcons}
      className="bg-white"
    />
  );
}

export function TutorAdminFeaturesSection() {
  return (
    <FeatureSection
      copy={tutorAdminFeaturesCopy}
      icons={adminIcons}
      tone="dark"
      className="border-b bg-primary"
    />
  );
}

export function TutorOnlineFeaturesSection() {
  return (
    <FeatureSection
      copy={tutorOnlineFeaturesCopy}
      icons={onlineIcons}
      className="border-b bg-background"
    />
  );
}

function FeatureSection({
  copy,
  icons,
  tone,
  className,
}: {
  copy: {
    eyebrow: string;
    title: string;
    description: string;
    items: readonly { title: string; description: string }[];
  };
  icons: LucideIcon[];
  tone?: "dark";
  className: string;
}) {
  return (
    <section className={cn("py-16 sm:py-20", className)}>
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={copy.eyebrow}
          title={copy.title}
          description={copy.description}
          tone={tone}
        />
        <FeatureGrid
          items={copy.items.map((item, index) => ({
            ...item,
            icon: icons[index],
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
