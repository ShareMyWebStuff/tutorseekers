import type { IconType } from "react-icons";
import {
  FaBookReader,
  FaBusinessTime,
  FaCalendarAlt,
  FaGlobe,
} from "react-icons/fa";
import { ImProfile } from "react-icons/im";
import type { Role } from "@/lib/roles";
import {
  favouritesPath,
  personalInfoPath,
  profilePath,
  profileVisitsPath,
  verificationPath,
  type CurrentUser,
} from "@/lib/session";
import type { SignInMethods } from "@/lib/sign-in-methods";

export type ActivityCardContent = {
  title: string;
  icon: IconType;
  links: ActivityLink[];
};

/** Just the name when the page is not built yet. */
export type ActivityLink = string | { label: string; href: string };

/** The cards each kind of account sees, as on the original site. */
export function activityCards(
  { id, role }: Pick<CurrentUser, "id" | "role">,
  { hasPassword, createdWithGoogle }: SignInMethods,
): ActivityCardContent[] {
  const isTutor = role === "tutor";
  return [
    {
      title: "My Profile",
      icon: ImProfile,
      links: [
        { label: "Create / Amend Profile", href: profilePath(id) },
        ...(isTutor
          ? [{ label: "Verification & Safety", href: verificationPath(id) }]
          : []),
        { label: "Messages", href: "/member/messages" },
        { label: "Profile Visits", href: profileVisitsPath(id) },
        { label: "Favourites", href: favouritesPath(id) },
      ],
    },
    {
      title: "Account Settings",
      icon: FaBookReader,
      links: [
        ...(hasPassword
          ? [{ label: "Reset Password", href: "/member/reset-password" }]
          : []),
        ...(createdWithGoogle
          ? []
          : [{ label: "Change Email", href: "/member/change-email" }]),
        ...(isTutor
          ? [{ label: "Personal Info", href: personalInfoPath(id) }]
          : []),
        "Settings",
      ],
    },
    ...lessonAndBusinessCards(id, role),
    {
      title: "Other Services",
      icon: FaGlobe,
      links: ["Knowledge Centre", "Video Courses", "Tutor Courses"],
    },
  ];
}

function lessonAndBusinessCards(id: string, role: Role): ActivityCardContent[] {
  const timeOff = {
    label: "Holidays / Illness",
    href: profilePath(id, "holidays-illness"),
  };
  const business = { title: "My Business", icon: FaBusinessTime };
  if (role === "admin") return [{ ...business, links: ["Fees"] }];
  if (role === "tutor") {
    return [
      {
        title: "My Lessons",
        icon: FaCalendarAlt,
        links: [
          {
            label: "Tutoring Availability",
            href: `${profilePath(id, "availability")}?from=activity-center`,
          },
          "Diary",
          "Booking Requests",
          timeOff,
        ],
      },
      // The original adds "Payments" once a payment provider is connected.
      { ...business, links: ["Payment Provider", "Finances", "Bank"] },
    ];
  }
  return [
    {
      title: "My Lessons",
      icon: FaBusinessTime,
      links: ["Diary", "Requests", timeOff],
    },
    { ...business, links: ["Payments"] },
  ];
}
