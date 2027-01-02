"use client";

import { Mail, MessageSquareMore } from "lucide-react";
import Link from "next/link";
import { MaybeLink } from "@/components/maybe-link";
import { useNotifications } from "@/components/use-notifications";
import type {
  MarkRead,
  NotificationItem,
  NotificationKind,
  NotificationList,
} from "@/lib/notification-types";

// The bookings page is not built yet, so its icon stays put.
const menus = [
  {
    kind: "message",
    label: "Open messages",
    href: "/member/messages",
    icon: Mail,
    title: "New messages",
    empty: "No unread messages.",
  },
  {
    kind: "booking",
    label: "Open booking request notifications",
    icon: MessageSquareMore,
    title: "Booking request updates",
    empty: "No new booking request messages.",
  },
] satisfies (Menu & { kind: NotificationKind })[];

type Menu = {
  label: string;
  href?: string;
  icon: typeof Mail;
  title: string;
  empty: string;
};

export function SiteHeaderNotifications({ userId }: { userId: string }) {
  const { data, markRead } = useNotifications(userId);
  return (
    <div className="flex items-center gap-3 py-3">
      {menus.map((menu) => (
        <NotificationMenu
          key={menu.kind}
          {...menu}
          list={data?.[menu.kind] ?? { unread: 0, items: [] }}
          onRead={markRead}
        />
      ))}
    </div>
  );
}

function NotificationMenu({
  kind,
  label,
  href,
  icon: Icon,
  title,
  empty,
  list: { unread, items },
  onRead,
}: Menu & {
  kind: NotificationKind;
  list: NotificationList;
  onRead: (what: MarkRead) => void;
}) {
  return (
    <div className="group relative">
      <MaybeLink
        href={href}
        className="relative inline-flex size-10 items-center justify-center rounded-full border text-[#e7e9ec] transition-colors hover:bg-[#e7e9ec]/10"
        aria-label={unread ? `${label}. ${unread} unread.` : label}
      >
        <Icon className="size-4" />
        {unread ? (
          <span className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-[#e6b25c] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-[#1c4966]">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </MaybeLink>
      {/* Read aloud when it changes, for people who cannot see the number. */}
      <p role="status" className="sr-only">
        {unread ? `${title}: ${unread} unread` : ""}
      </p>
      <div className="absolute top-full right-0 z-50 hidden w-[320px] pt-3 group-focus-within:block group-hover:block">
        <div className="rounded-2xl border bg-white p-3 text-[#1c4966] shadow-xl">
          <p className="px-2 pb-2 text-sm font-semibold">{title}</p>
          {items.length ? (
            <>
              <ul className="space-y-2">
                {items.map((item) => (
                  <li key={item.id}>
                    <Item item={item} onOpen={() => onRead({ id: item.id })} />
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="mt-2 rounded-md px-2 py-1.5 text-sm font-medium underline"
                onClick={() => onRead({ kind, upTo: items[0].id })}
              >
                Mark all as read
              </button>
            </>
          ) : (
            <p className="px-2 py-3 text-sm text-muted-foreground">{empty}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Item({
  item,
  onOpen,
}: {
  item: NotificationItem;
  onOpen: () => void;
}) {
  const className = "block rounded-xl border bg-[#f8fafc] px-3 py-2";
  const words = (
    <>
      <span className="block text-sm font-medium break-words">
        {item.title}
      </span>
      {item.body ? (
        <span className="mt-1 line-clamp-2 block text-xs break-words">
          {item.body}
        </span>
      ) : null}
    </>
  );
  return item.href ? (
    <Link href={item.href} className={className} onClick={onOpen}>
      {words}
    </Link>
  ) : (
    <div className={className}>{words}</div>
  );
}
