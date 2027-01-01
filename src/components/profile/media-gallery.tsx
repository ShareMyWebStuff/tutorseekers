"use client";

import {
  Camera,
  CheckCircle2,
  Clock3,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Video,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FormMessage } from "@/components/form/form-message";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { mediaRules, type MediaKind } from "@/lib/files/rules";
import type { OwnMedia } from "@/lib/profile/media";
import { cn } from "@/lib/utils";
import { ReviewNote, StatusBadge } from "./cards";
import { mediaWords } from "./media-words";
import { useListEditor } from "./use-list-editor";

type Item = OwnMedia & { url: string };

/** Someone's own photos or videos: choose the one to show, or delete them. */
export function MediaGallery({
  kind,
  items,
  addHref,
  profileHref,
  canAdd,
  justAdded,
}: {
  kind: MediaKind;
  items: Item[];
  addHref: string;
  profileHref: string;
  /** False until file storage is set up. */
  canAdd: boolean;
  justAdded: boolean;
}) {
  const { one } = mediaWords[kind];
  const { limit } = mediaRules[kind];
  const list = useListEditor(profileHref);
  const [showing, setShowing] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const AddIcon = kind === "photo" ? Camera : Video;

  function choose(item: Item) {
    void list.change(
      "media/active",
      { kind, id: item.isActive ? null : item.id },
      item.isActive
        ? `Your ${one} is hidden.`
        : `Your profile now shows this ${one}.`,
    );
  }

  function remove(item: Item) {
    setDeleting(null);
    void list.change("media/remove", { id: item.id }, `The ${one} is deleted.`);
  }

  return (
    <>
      {list.result ? (
        <FormMessage kind={list.result.kind}>{list.result.text}</FormMessage>
      ) : justAdded ? (
        <FormMessage kind="success">
          Your {one} is uploaded. We will check it before others can see it.
        </FormMessage>
      ) : null}
      {canAdd ? null : (
        <FormMessage kind="error">
          Photos and videos cannot be added yet. Please try again later.
        </FormMessage>
      )}

      <div className="space-y-1">
        <h2 className="font-semibold">
          You have {items.length} of {limit} {one}s uploaded.
        </h2>
        <p className="text-sm text-brand-slate">
          Only one {one} can be active on your profile at a time.
          {items.length >= limit ? " Delete one to add another." : ""}
        </p>
      </div>

      <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item, index) => {
          const name = `${one} ${index + 1}`;
          const isApproved = item.status === "verified";
          return (
            <li
              key={item.id}
              className={cn(
                "flex flex-col rounded-xl border bg-card p-3 shadow-sm",
                item.status === "rejected" && "border-destructive/40",
              )}
            >
              <div className="relative">
                <button
                  type="button"
                  aria-label={`Open ${name}`}
                  onClick={() => setShowing(item)}
                  className="relative block h-56 w-full overflow-hidden rounded-lg bg-[#eef4fa] outline-none focus-visible:ring-3 focus-visible:ring-ring"
                >
                  {kind === "photo" ? (
                    <Image
                      src={item.url}
                      alt=""
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    // A moment in, as the first picture is often black.
                    <video
                      src={`${item.url}#t=0.5`}
                      preload="metadata"
                      muted
                      playsInline
                      className="size-full object-cover"
                    />
                  )}
                </button>
                <div className="pointer-events-none absolute top-3 left-3">
                  {item.status === "pending" ? (
                    <span className="inline-flex items-center gap-2 rounded-md border border-[#f5c56f] bg-[#fff6d8] px-3 py-2 text-sm font-semibold shadow-sm">
                      <Clock3
                        className="size-4 text-[#a86c00]"
                        aria-hidden="true"
                      />
                      Awaiting admin verification
                    </span>
                  ) : item.isActive ? (
                    <span className="inline-flex items-center gap-2 rounded-md border border-brand-teal-line bg-brand-teal-soft px-3 py-2 text-sm font-semibold text-brand-teal-dark shadow-sm">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      Active {one}
                    </span>
                  ) : (
                    <StatusBadge status={item.status} />
                  )}
                </div>
              </div>
              {item.note ? (
                <div className="mt-3">
                  <ReviewNote id={`note-${item.id}`} note={item.note} />
                </div>
              ) : null}
              <div className="mt-auto grid grid-cols-2 gap-3 pt-4">
                <Button
                  variant="outline"
                  className="text-brand-teal-dark"
                  aria-label={`Delete ${name}`}
                  disabled={list.isBusy}
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 aria-hidden="true" />
                  Delete
                </Button>
                <Button
                  aria-label={
                    item.isActive ? `Hide ${name}` : `Set as active: ${name}`
                  }
                  disabled={list.isBusy || !isApproved}
                  onClick={() => choose(item)}
                >
                  <CheckCircle2 aria-hidden="true" />
                  {item.isActive ? `Hide ${one}` : "Set as active"}
                </Button>
              </div>
            </li>
          );
        })}
        {canAdd && items.length < limit ? (
          <li>
            <Link
              href={addHref}
              className="flex h-full min-h-80 flex-col items-center justify-center rounded-xl border border-dashed bg-card p-8 text-center transition-colors hover:border-brand-teal hover:bg-[#f8fcfc]"
            >
              <span className="relative flex size-24 items-center justify-center rounded-full border border-dashed text-[#8aa0b4]">
                <AddIcon className="size-11" aria-hidden="true" />
                <PlusCircle
                  className="absolute top-4 right-4 size-6 fill-white text-brand-orange"
                  aria-hidden="true"
                />
              </span>
              <span className="mt-6 text-xl font-semibold">
                Add {items.length > 0 ? "another" : "a"} {one}
              </span>
              <span className="mt-2 text-brand-slate">
                Up to {limit} in total
              </span>
            </Link>
          </li>
        ) : null}
      </ul>

      <p className="flex items-center gap-3 text-sm text-brand-slate">
        <ShieldCheck
          className="size-6 shrink-0 text-brand-teal-dark"
          aria-hidden="true"
        />
        Our team checks every profile {one} before others can see it.
      </p>

      <Dialog
        open={showing !== null}
        onOpenChange={(isOpen) => isOpen || setShowing(null)}
      >
        <DialogContent className="max-w-4xl">
          <DialogTitle>Your profile {one}</DialogTitle>
          {showing && kind === "photo" ? (
            <Image
              src={showing.url}
              alt={`Your profile ${one}`}
              width={1024}
              height={1024}
              unoptimized
              className="max-h-[70vh] w-full object-contain"
            />
          ) : null}
          {showing && kind === "video" ? (
            <video
              src={showing.url}
              controls
              playsInline
              className="max-h-[70vh] w-full bg-black"
            />
          ) : null}
          <Button
            variant="outline"
            className="justify-self-end text-brand-teal-dark"
            onClick={() => setShowing(null)}
          >
            Close
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(isOpen) => isOpen || setDeleting(null)}
      >
        <DialogContent>
          <DialogTitle>Delete this {one}?</DialogTitle>
          <DialogDescription>
            {deleting?.isActive
              ? `This is the ${one} your profile shows. `
              : null}
            You cannot undo this.
          </DialogDescription>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              className="text-brand-teal-dark"
              onClick={() => setDeleting(null)}
            >
              Keep {one}
            </Button>
            <Button
              className="border-destructive bg-destructive shadow-none hover:bg-destructive/90"
              onClick={() => deleting && remove(deleting)}
            >
              Delete {one}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
