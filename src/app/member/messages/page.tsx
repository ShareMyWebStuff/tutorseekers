import type { Metadata } from "next";
import { z } from "zod";
import { MessagesView } from "@/components/messages/messages-view";
import { BackLink } from "@/components/profile/back-link";
import { getConversation, getInbox } from "@/lib/messaging/conversations";
import { activityCenterPath, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({
  searchParams,
}: PageProps<"/member/messages">) {
  const user = await requireUser("/member/messages");
  const thread = z.uuid().safeParse((await searchParams).thread);
  const [inbox, conversation] = await Promise.all([
    getInbox(user.id),
    thread.success ? getConversation(user.id, thread.data) : null,
  ]);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <BackLink
        label="Back to Activity Center"
        href={activityCenterPath(user.id)}
      />
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold md:text-4xl">Messages</h1>
        <p className="text-sm text-brand-slate">
          Follow your conversation threads and reply to messages here.
        </p>
      </header>
      <MessagesView
        ownName={user.name}
        inbox={inbox}
        conversation={conversation}
      />
    </div>
  );
}
