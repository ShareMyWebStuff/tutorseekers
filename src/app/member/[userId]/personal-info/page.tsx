import type { Metadata } from "next";
import { PersonalInfoForm } from "@/components/account/personal-info-form";
import { getOwnProfile } from "@/lib/profile/read";
import { activityCenterPath, requirePersonalInfo } from "@/lib/session";
import { titles } from "@/lib/sign-up/schema";

export const metadata: Metadata = { title: "Personal Info" };

export default async function PersonalInfoPage({
  params,
}: PageProps<"/member/[userId]/personal-info">) {
  const { id } = await requirePersonalInfo((await params).userId);
  const profile = await getOwnProfile(id);
  return (
    <PersonalInfoForm
      values={{
        preferredName: profile.preferredName,
        title: titles.find((title) => title === profile.honorific),
        firstName: profile.firstName ?? "",
        lastName: profile.lastName ?? "",
        phone: profile.phone ?? "",
        mobile: profile.mobile ?? "",
        addressLine1: profile.addressLine1 ?? "",
        addressLine2: profile.addressLine2 ?? "",
        postcode: profile.postcode,
        placeId: profile.placeId,
        town: profile.town,
        county: profile.county ?? "",
        countryCode: "GB",
      }}
      activityCenterHref={activityCenterPath(id)}
    />
  );
}
