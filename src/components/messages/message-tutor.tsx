"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  MessageCircle,
  MessageSquareText,
  Send,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormMessage } from "@/components/form/form-message";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendMessage } from "@/lib/messaging/client";
import { enquirySchema, MESSAGE_MAX } from "@/lib/messaging/schema";

type Props = { tutorId: string; name: string };

const helpful = ["year group", "subject", "goals", "availability"];

/** The button on a tutor's page or in a list, and the box it opens. */
export function MessageTutor({
  tutorId,
  name,
  isDisabled = false,
  isShort = false,
}: Props & {
  isDisabled?: boolean;
  /** Only says "Message", for lists where their name is beside it. */
  isShort?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        className={isShort ? undefined : "w-full"}
        disabled={isDisabled}
        onClick={() => setIsOpen(true)}
      >
        {isShort ? (
          <>
            Message<span className="sr-only"> {name}</span>
          </>
        ) : (
          <>
            {" "}
            <MessageSquareText aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-left">
              Message {name}
            </span>
            <ArrowRight aria-hidden="true" />
          </>
        )}
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[600px] gap-5 text-brand-ink">
          <Enquiry
            tutorId={tutorId}
            name={name}
            onClose={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function Enquiry({ tutorId, name, onClose }: Props & { onClose: () => void }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { register, handleSubmit, setError, control, formState } = useForm({
    resolver: zodResolver(enquirySchema),
    defaultValues: { tutorId, message: "" },
  });
  const { errors, isSubmitting } = formState;
  const message = useWatch({ control, name: "message" });
  const error = errors.message?.message;

  const send = handleSubmit(async (input) => {
    const { conversationId, problem } = await sendMessage(input);
    if (!conversationId) return setError("root", { message: problem });
    setSentTo(conversationId);
  });

  const heading = (
    <div className="flex items-start gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-teal-dark text-white">
        <MessageCircle className="size-6" aria-hidden="true" />
      </span>
      <div className="min-w-0 space-y-2">
        <DialogTitle className="text-2xl leading-tight wrap-anywhere">
          Message {name}
        </DialogTitle>
        <DialogDescription>
          Tell {name} who needs help, what level they&apos;re studying, and what
          you&apos;d like support with.
        </DialogDescription>
      </div>
    </div>
  );

  if (sentTo) {
    return (
      <>
        {heading}
        <FormMessage kind="success">Message sent to the tutor.</FormMessage>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Link
            href={`/member/messages?thread=${sentTo}`}
            className={buttonVariants()}
          >
            View conversation
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      {heading}
      <div className="rounded-xl border border-brand-teal-line bg-brand-teal-soft p-4">
        <p className="text-sm font-semibold">Helpful to include:</p>
        <ul className="mt-3 flex flex-wrap gap-x-7 gap-y-2">
          {helpful.map((item) => (
            <li
              key={item}
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand-slate"
            >
              <CheckCircle2
                className="size-4 text-brand-teal-dark"
                aria-hidden="true"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <form method="post" onSubmit={send} noValidate className="space-y-5">
        {errors.root?.message ? (
          <FormMessage kind="error">{errors.root.message}</FormMessage>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="enquiry" className="font-semibold">
            Message
          </Label>
          <Textarea
            id="enquiry"
            rows={6}
            maxLength={MESSAGE_MAX}
            placeholder={`Hi ${name}, I'm looking for Maths support for my daughter in Year 9. She needs help building confidence with algebra and preparing for end-of-year tests. We're usually free Mondays or Wednesdays after school.`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "enquiry-error" : "enquiry-count"}
            {...register("message")}
          />
          {error ? (
            <p
              id="enquiry-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          <p id="enquiry-count" className="text-xs text-brand-slate">
            {message.length} / {MESSAGE_MAX} characters
          </p>
          <p className="flex items-center gap-2 text-sm text-brand-slate">
            <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
            Your message will be sent through TutorSeekers.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || message.trim().length === 0}
          >
            <Send aria-hidden="true" />
            {isSubmitting ? "Sending..." : "Send enquiry"}
          </Button>
        </div>
      </form>
    </>
  );
}
