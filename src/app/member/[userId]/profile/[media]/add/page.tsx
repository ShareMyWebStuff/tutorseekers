import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MediaFrame } from "@/components/profile/media-frame";
import { MediaUploader } from "@/components/profile/media-uploader";
import { kindFromPath, mediaWords } from "@/components/profile/media-words";
import { fileStore } from "@/lib/files/store";
import { hasRoom } from "@/lib/profile/media";
import { profilePath, requireProfileOwner, requireTutor } from "@/lib/session";

type Props = PageProps<"/member/[userId]/profile/[media]/add">;

const words = {
  photo: {
    title: "Profile Photo Upload",
    intro: "Upload a photo of yourself and adjust it before saving.",
    check: "Adjust the crop, zoom or rotation so your face is easy to see.",
  },
  video: {
    title: "Profile Video Upload",
    intro:
      "Upload a short video to introduce yourself to potential students and parents.",
    check:
      "Check the preview so students and parents can clearly see and hear you.",
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kind = kindFromPath((await params).media);
  return kind ? { title: words[kind].title } : {};
}

export default async function AddMediaPage({ params }: Props) {
  const { userId, media } = await params;
  const kind = kindFromPath(media);
  if (!kind) notFound();
  const { path, one } = mediaWords[kind];
  const allow = kind === "video" ? requireTutor : requireProfileOwner;
  const { id } = await allow(userId, `${path}/add`);
  const galleryHref = profilePath(id, path);
  if (!fileStore() || !(await hasRoom(id, kind))) redirect(galleryHref);

  const { title, intro, check } = words[kind];
  return (
    <MediaFrame
      back={{ label: `Back to ${mediaWords[kind].title}`, href: galleryHref }}
      title={title}
      intro={intro}
      steps={[
        `Choose a ${one} of yourself.`,
        check,
        "When you are happy with it, click Upload.",
      ]}
    >
      <MediaUploader kind={kind} galleryHref={galleryHref} />
    </MediaFrame>
  );
}
