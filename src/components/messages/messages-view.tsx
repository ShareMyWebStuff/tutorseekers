"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormMessage } from "@/components/form/form-message";
import { lookAgain, onLookAgain } from "@/components/look-again";
import {
  CardHeading,
  EmptyState,
  panelStyle,
  RoundIcon,
} from "@/components/profile/cards";
import type { Conversation, InboxItem } from "@/lib/messaging/conversations";
import { cn } from "@/lib/utils";
import { ConversationPanel, Initial } from "./conversation-panel";

/**
 * Someone's conversations, and the one they opened. The words come from the
 * server, which is asked again whenever a message arrives or is read.
 */
export function MessagesView({
  ownName,
  inbox,
  conversation,
}: {
  ownName: string;
  inbox: InboxItem[];
  conversation: Conversation | null;
}) {
  const router = useRouter();
  const [isDeleted, setIsDeleted] = useState(false);

  useEffect(() => onLookAgain(() => router.refresh()), [router]);

  return (
    <>
      {isDeleted && !conversation ? (
        <FormMessage kind="success">Conversation deleted.</FormMessage>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start xl:grid-cols-[420px_minmax(0,1fr)]">
        <section
          aria-label="Inbox"
          // On a phone there is only room for one of the two.
          className={cn(panelStyle, "p-0", conversation && "hidden lg:block")}
        >
          <div className="border-b px-5 py-4">
            <CardHeading icon={Mail}>Inbox</CardHeading>
          </div>
          <div className="p-4">
            {inbox.length === 0 ? (
              <EmptyState>No conversations yet.</EmptyState>
            ) : (
              <ul className="space-y-2">
                {inbox.map((item) => (
                  <li key={item.id}>
                    <InboxLink
                      item={item}
                      isOpen={item.id === conversation?.id}
                      onOpen={() => setIsDeleted(false)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {conversation ? (
          <ConversationPanel
            key={conversation.id}
            ownName={ownName}
            conversation={conversation}
            onDeleted={() => {
              setIsDeleted(true);
              router.push("/member/messages");
              lookAgain();
            }}
          />
        ) : (
          <section
            className={cn(
              panelStyle,
              "hidden min-h-[270px] flex-col items-center justify-center py-12 text-center lg:flex",
            )}
          >
            <RoundIcon icon={Mail} className="size-20 [&_svg]:size-10" />
            <h2 className="mt-6 text-lg font-semibold">
              Select a message to view the conversation
            </h2>
            <p className="mt-2 max-w-xs text-sm text-brand-slate">
              Reply to students, parents or tutors from one organised inbox.
            </p>
          </section>
        )}
      </div>
    </>
  );
}

function InboxLink({
  item: { id, name, latestMessage, latestAtLabel, unread },
  isOpen,
  onOpen,
}: {
  item: InboxItem;
  isOpen: boolean;
  onOpen: () => void;
}) {
  return (
    <Link
      href={`/member/messages?thread=${id}`}
      aria-current={isOpen ? "true" : undefined}
      onClick={onOpen}
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 transition-colors",
        isOpen
          ? "border-brand-teal-dark bg-brand-teal-soft"
          : "border-transparent hover:border-brand-teal-line hover:bg-background",
      )}
    >
      <Initial name={name} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-3">
          <span className="truncate text-sm font-semibold">{name}</span>
          <span className="shrink-0 text-xs text-brand-slate">
            {latestAtLabel}
          </span>
        </span>
        <span className="mt-1 line-clamp-2 text-sm wrap-anywhere text-brand-slate">
          {latestMessage}
        </span>
      </span>
      {unread > 0 ? (
        <span className="mt-6 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-teal-dark px-2 text-xs font-semibold text-white">
          {unread}
          <span className="sr-only"> unread</span>
        </span>
      ) : null}
    </Link>
  );
}
