import { UserRound } from "lucide-react";
import { AboutWords } from "@/components/profile/about-card";
import { EmptyState, SectionCard } from "@/components/profile/cards";
import { FamilyHeader } from "@/components/profile/family-profile";
import { PhotoFrame } from "@/components/profile/header-card";
import { joinedLabel, lastOnlineLabel } from "@/lib/profile/labels";
import type { PublicProfile } from "@/lib/profile/public";

/** A parent or student, as tutors see them. */
export function PublicFamily({ profile }: { profile: PublicProfile }) {
  const { preferredName, title, about } = profile;
  return (
    <>
      <h1 className="text-3xl font-semibold md:text-4xl">
        {preferredName}&apos;s profile
      </h1>
      <FamilyHeader
        name={preferredName}
        accountType={profile.role === "parent" ? "Parent" : "Student"}
        town={profile.town}
        words={title || ""}
        joined={joinedLabel(profile.createdAt)}
        lastOnline={lastOnlineLabel(profile.lastOnlineAt)}
        photo={
          <PhotoFrame
            url={profile.photoUrl}
            alt={`${preferredName}'s profile photo`}
            className="size-52"
          />
        }
      />
      <SectionCard title={`About ${preferredName}`} icon={UserRound}>
        {about.aboutYou ? (
          <AboutWords text={about} isTutor={false} />
        ) : (
          <EmptyState>
            {preferredName} has not added anything here yet.
          </EmptyState>
        )}
      </SectionCard>
    </>
  );
}
