import { tutorSearchHref } from "@/lib/search/criteria";

/** No `href` when the page is not built yet. */
export type SiteLink = { label: string; href?: string };

export const resourceLinks: SiteLink[] = [
  { label: "Knowledge Centre" },
  { label: "Video Courses" },
  { label: "Tutor Courses" },
  { label: "Blogs" },
];

export const searchLinks: SiteLink[] = [
  { label: "Courses" },
  { label: "Tutor Search", href: tutorSearchHref() },
  { label: "Maths Tutors", href: tutorSearchHref({ subject: "maths" }) },
];
