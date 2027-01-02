"use client";

import { ArrowLeft, Lock, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { FormMessage } from "@/components/form/form-message";
import { lookAgain } from "@/components/look-again";
import { panelStyle } from "@/components/profile/cards";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  readConversation,
  removeConversation,
  sendMessage,
} from "@/lib/messaging/client";
import type { Conversation } from "@/lib/messaging/conversations";
import { splitLinks } from "@/lib/messaging/labels";
import { MESSAGE_MAX } from "@/lib/messaging/schema";
import { cn } from "@/lib/utils";

/** One conversation: its messages, a box to reply, and a way to delete it. */
export function ConversationPanel({
  ownName,
  conversation,
  onDeleted,
}: {
  ownName: string;
  conversation: Conversation;
  onDeleted: () => void;
}) {
  const { id, name, town, messages } = conversation;
  const newest = messages[messages.length - 1].id;
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [newest]);

  // Runs again each time the server answers, so new messages count as read
  // while the page is in view. A page in a hidden tab is looked at later.
  useEffect(() => {
    const isUnread = conversation.messages.some(
      ({ isMine, isRead }) => !isMine && !isRead,
    );
    if (!isUnread || document.visibilityState !== "visible") return;
    void readConversation(id, newest).then((worked) => {
      if (worked) lookAgain();
    });
  }, [conversation, id, newest]);

  return (
    <section aria-label={`Conversation with ${name}`} className={panelStyle}>
      <Link
        href="/member/messages"
        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-teal-dark underline lg:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All messages
      </Link>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold wrap-anywhere">{name}</h2>
          {town ? <p className="text-sm text-brand-slate">{town}</p> : null}
        </div>
        <DeleteButton conversationId={id} onDeleted={onDeleted} />
      </div>

      <div
        ref={list}
        role="log"
        aria-label="Messages"
        // So that it can be scrolled with a keyboard.
        tabIndex={0}
        className="my-5 max-h-[60vh] min-h-40 overflow-y-auto rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ol className="space-y-4">
          {messages.map((message) => (
            <Bubble
              key={message.id}
              message={message}
              sender={message.isMine ? ownName : name}
            />
          ))}
        </ol>
      </div>

      <ReplyForm conversationId={id} />
      <p className="mt-4 flex items-center gap-2 text-xs text-brand-slate">
        <Lock className="size-4 shrink-0" aria-hidden="true" />
        Replies are sent securely through TutorSeekers.
      </p>
    </section>
  );
}

export function Initial({
  name,
  isMine = false,
}: {
  name: string;
  isMine?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        isMine ? "bg-brand-teal-dark text-white" : "bg-muted text-brand-ink",
      )}
    >
      {[...name.trim()][0]?.toUpperCase() ?? "?"}
    </span>
  );
}

function Bubble({
  message: { body, sentAtLabel, isMine, isRead },
  sender,
}: {
  message: Conversation["messages"][number];
  sender: string;
}) {
  return (
    <li className={cn("flex gap-3", isMine && "flex-row-reverse")}>
      <Initial name={sender} isMine={isMine} />
      <div
        className={cn(
          "max-w-[78%] min-w-0 rounded-xl border px-4 py-3 text-sm shadow-sm",
          isMine && "border-brand-teal-line bg-brand-teal-soft",
        )}
      >
        <p
          className={cn(
            "mb-1 text-xs font-semibold text-brand-slate",
            isMine && "sr-only",
          )}
        >
          {isMine ? "You" : sender}
        </p>
        <p className="leading-6 wrap-anywhere whitespace-pre-wrap">
          {splitLinks(body).map(({ text, href }, index) =>
            href ? (
              <a
                key={index}
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="font-medium underline"
              >
                {text}
              </a>
            ) : (
              text
            ),
          )}
        </p>
        <p className="mt-2 text-right text-xs text-brand-slate">
          {sentAtLabel}
          {isMine ? (
            <span
              title={isRead ? "Seen" : "Sent"}
              className="ml-2 text-brand-teal-dark"
            >
              <span aria-hidden="true">{isRead ? "✓✓" : "✓"}</span>
              <span className="sr-only">{isRead ? "Seen" : "Sent"}</span>
            </span>
          ) : null}
        </p>
      </div>
    </li>
  );
}

function ReplyForm({ conversationId }: { conversationId: string }) {
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState<string>();
  const [isSending, startSending] = useTransition();
  const isEmpty = message.trim().length === 0;

  function send(event: FormEvent) {
    event.preventDefault();
    if (isEmpty || isSending) return;
    startSending(async () => {
      const answer = await sendMessage({ conversationId, message });
      setProblem(answer.problem);
      if (answer.problem) return;
      setMessage("");
      lookAgain();
    });
  }

  return (
    <form method="post" onSubmit={send} className="space-y-3">
      {problem ? <FormMessage kind="error">{problem}</FormMessage> : null}
      <div className="rounded-xl border focus-within:ring-2 focus-within:ring-ring">
        <Textarea
          aria-label="Your message"
          placeholder="Write your message..."
          rows={3}
          maxLength={MESSAGE_MAX}
          value={message}
          readOnly={isSending}
          onChange={(event) => setMessage(event.target.value)}
          className="min-h-[90px] resize-none border-0 focus-visible:ring-0"
        />
        <div className="flex justify-end border-t px-4 py-3">
          <Button type="submit" disabled={isEmpty || isSending}>
            {isSending ? "Sending..." : "Send message"}
            <Send aria-hidden="true" />
          </Button>
        </div>
      </div>
    </form>
  );
}

function DeleteButton({
  conversationId,
  onDeleted,
}: {
  conversationId: string;
  onDeleted: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [isDeleting, startDeleting] = useTransition();

  const remove = () =>
    startDeleting(async () => {
      const answer = await removeConversation(conversationId);
      setProblem(answer.problem);
      if (!answer.problem) onDeleted();
    });

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="text-brand-teal-dark"
        onClick={() => setIsOpen(true)}
      >
        <Trash2 aria-hidden="true" />
        Delete thread
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="text-brand-ink">
          <DialogTitle>Delete thread</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this conversation from your inbox?
          </DialogDescription>
          {problem ? <FormMessage kind="error">{problem}</FormMessage> : null}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              disabled={isDeleting}
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={remove}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
