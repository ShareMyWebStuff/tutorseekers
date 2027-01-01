import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MediaFrame } from "@/components/profile/media-frame";
import { MediaGallery } from "@/components/profile/media-gallery";
import { kindFromPath, mediaWords } from "@/components/profile/media-words";
import { mediaRules } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import { getOwnMedia, mediaUrl } from "@/lib/profile/media";
import { profilePath, requireProfileOwner, requireTutor } from "@/lib/session";

type Props = PageProps<"/member/[userId]/profile/[media]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kind = kindFromPath((await params).media);
  return kind ? { title: mediaWords[kind].title } : {};
}

/** Profile photos, and tutors' profile videos. */
export default async function MediaPage({ params, searchParams }: Props) {
  const { userId, media } = await params;
  const kind = kindFromPath(media);
  if (!kind) notFound();
  const { path, one, title } = mediaWords[kind];
  const allow = kind === "video" ? requireTutor : requireProfileOwner;
  const { id } = await allow(userId, path);
  const items = (await getOwnMedia(id)).filter((item) => item.kind === kind);

  return (
    <MediaFrame
      back={{ label: "Back to Profile", href: profilePath(id) }}
      title={title}
      intro={
        kind === "photo"
          ? "Your photo can appear on your public profile and next to your comments."
          : "A video helps you introduce yourself to students and parents."
      }
      steps={[
        `Upload a ${one} of yourself.`,
        `We check it. Once it is approved it shows on your public profile, unless you already show another ${one}.`,
        `You can have up to ${mediaRules[kind].limit} ${one}s, and delete them or change which is active at any time.`,
      ]}
    >
      <MediaGallery
        kind={kind}
        items={items.map((item) => ({ ...item, url: mediaUrl(item.id) }))}
        addHref={profilePath(id, `${path}/add`)}
        profileHref={profilePath(id)}
        canAdd={fileStore() !== null}
        justAdded={(await searchParams).added === "1"}
      />
    </MediaFrame>
  );
}
