import type { IconType } from "react-icons";
import {
  FaBookReader,
  FaBusinessTime,
  FaCalendarAlt,
  FaGlobe,
} from "react-icons/fa";
import { ImProfile } from "react-icons/im";
import type { Role } from "@/lib/roles";

export type ActivityCardContent = {
  title: string;
  icon: IconType;
  /** None of these pages are built yet. */
  links: string[];
};

/** The cards each kind of account sees, as on the original site. */
export function activityCards(role: Role): ActivityCardContent[] {
  const isTutor = role === "tutor";
  return [
    {
      title: "My Profile",
      icon: ImProfile,
      links: [
        "Create / Amend Profile",
        ...(isTutor ? ["Verification & Safety"] : []),
        "Messages",
        "Profile Visits",
        "Favourites",
      ],
    },
    {
      title: "Account Settings",
      icon: FaBookReader,
      links: [
        "Reset Password",
        "Change Email",
        ...(isTutor ? ["Personal Info"] : []),
        "Settings",
      ],
    },
    ...lessonAndBusinessCards(role),
    {
      title: "Other Services",
      icon: FaGlobe,
      links: ["Knowledge Centre", "Video Courses", "Tutor Courses"],
    },
  ];
}

function lessonAndBusinessCards(role: Role): ActivityCardContent[] {
  const business = { title: "My Business", icon: FaBusinessTime };
  if (role === "admin") return [{ ...business, links: ["Fees"] }];
  if (role === "tutor") {
    return [
      {
        title: "My Lessons",
        icon: FaCalendarAlt,
        links: [
          "Tutoring Availability",
          "Diary",
          "Booking Requests",
          "Holidays / Illness",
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
      links: ["Diary", "Requests", "Holidays / Illness"],
    },
    { ...business, links: ["Payments"] },
  ];
}
