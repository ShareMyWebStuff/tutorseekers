import { Mail, MessageSquareMore } from "lucide-react";
import { PlaceholderLink } from "@/components/placeholder-link";

// Messages and bookings are not built yet, so both are always empty.
const notifications = [
  {
    label: "Open messages",
    icon: Mail,
    title: "New messages",
    empty: "No unread messages.",
  },
  {
    label: "Open booking request notifications",
    icon: MessageSquareMore,
    title: "Booking request updates",
    empty: "No new booking request messages.",
  },
];

export function SiteHeaderNotifications() {
  return (
    <div className="flex items-center gap-3 py-3">
      {notifications.map(({ label, icon: Icon, title, empty }) => (
        <div key={label} className="group relative">
          <PlaceholderLink
            className="inline-flex size-10 items-center justify-center rounded-full border text-[#e7e9ec] transition-colors hover:bg-[#e7e9ec]/10"
            aria-label={label}
          >
            <Icon className="size-4" />
          </PlaceholderLink>
          <div className="absolute top-full right-0 z-50 hidden w-[320px] pt-3 group-focus-within:block group-hover:block">
            <div className="rounded-2xl border bg-white p-3 text-[#1c4966] shadow-xl">
              <p className="px-2 pb-2 text-sm font-semibold">{title}</p>
              <p className="px-2 py-3 text-sm text-muted-foreground">{empty}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
