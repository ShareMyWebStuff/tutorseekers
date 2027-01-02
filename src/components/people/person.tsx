import Image from "next/image";
import type { Person } from "@/lib/profile/public";
import { lastOnlineLabel } from "@/lib/profile/labels";
import { cn } from "@/lib/utils";

/** The parts that the lists of people are made of. */

export const personRow = "grid gap-4 px-5 py-5 lg:items-center";

export const roleNames = {
  tutor: "Tutor",
  parent: "Parent",
  student: "Student",
  admin: "Admin",
};

/** A round photo, or their initials until they have one. */
export function PersonPhoto({
  person: { photoUrl, preferredName },
}: {
  person: Person;
}) {
  const style = "size-16 shrink-0 rounded-full";
  if (photoUrl) {
    return (
      <Image
        src={photoUrl}
        // Their name is always beside it.
        alt=""
        width={64}
        height={64}
        unoptimized
        className={cn(style, "object-cover")}
      />
    );
  }
  const initials = preferredName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className={cn(
        style,
        "flex items-center justify-center bg-[#dff7ef] text-xl font-semibold text-brand-teal-dark",
      )}
    >
      {initials}
    </span>
  );
}

export function NewBadge() {
  return (
    <span className="rounded-full bg-[#dff7ef] px-2 py-0.5 text-xs font-semibold text-brand-teal-dark">
      New
    </span>
  );
}

export function LastActive({ date }: { date: Date }) {
  const label = lastOnlineLabel(date);
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          label === "Now" ? "bg-[#13b981]" : "bg-[#9aaabb]",
        )}
      />
      {label}
    </span>
  );
}
