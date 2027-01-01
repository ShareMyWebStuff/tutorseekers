import type { MediaKind } from "@/lib/files/rules";

/** What the photo and video pages call things. */
export const mediaWords = {
  photo: { path: "photos", one: "photo", title: "Profile Photos" },
  video: { path: "videos", one: "video", title: "Profile Videos" },
} as const satisfies Record<MediaKind, object>;

export const kindFromPath = (path: string): MediaKind | null =>
  path === "photos" ? "photo" : path === "videos" ? "video" : null;
