/** What people may add to their profile. Shared by the pages and the server. */

export const mediaKinds = ["photo", "video"] as const;
export type MediaKind = (typeof mediaKinds)[number];

const MB = 1024 * 1024;

export const mediaRules = {
  photo: {
    /** How many someone may have at once. */
    limit: 5,
    maxBytes: 8 * MB,
    accept: "image/jpeg,image/png,image/webp",
    formats: "JPG, PNG or WebP",
  },
  video: {
    limit: 2,
    maxBytes: 100 * MB,
    accept: "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm",
    formats: "MP4, MOV or WebM",
  },
} satisfies Record<MediaKind, object>;

/** Proof of a qualification. Each one has its own. */
export const certificateRules = {
  limit: 10,
  maxBytes: 10 * MB,
  accept: "image/jpeg,image/png,application/pdf",
  formats: "JPG, PNG or PDF",
};

/** A DBS certificate, which may be several pages. */
export const dbsRules = {
  /** How many certificates a tutor may have at once. */
  limit: 5,
  maxFiles: 4,
  /** For each file. */
  maxBytes: 8 * MB,
  accept: certificateRules.accept,
  formats: certificateRules.formats,
};

export const inMegabytes = (bytes: number) => `${Math.round(bytes / MB)}MB`;

/** Photos are square. */
export const photoSize = { min: 256, max: 1024 };
