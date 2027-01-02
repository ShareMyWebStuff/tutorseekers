"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

/** The back button around an editing form, which asks before losing changes. */
export function EditorFrame({
  profileHref,
  backLabel = "Back to Profile",
  isDirty,
  onSave,
  children,
}: {
  /** Where the back button leads. */
  profileHref: string;
  backLabel?: string;
  isDirty: boolean;
  onSave: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <Button
        variant="outline"
        className="border-border text-brand-ink"
        onClick={() => (isDirty ? setIsAsking(true) : router.push(profileHref))}
      >
        <ArrowLeft aria-hidden="true" />
        {backLabel}
      </Button>
      {children}
      <Dialog open={isAsking} onOpenChange={setIsAsking}>
        <DialogContent>
          <DialogTitle>You have unsaved changes</DialogTitle>
          <DialogDescription>
            Choose whether to discard your edits, save them, or stay on this
            page.
          </DialogDescription>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              className="text-brand-teal-dark sm:mr-auto"
              onClick={() => router.push(profileHref)}
            >
              Discard changes
            </Button>
            <Button
              variant="outline"
              className="text-brand-teal-dark"
              onClick={() => setIsAsking(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setIsAsking(false);
                onSave();
              }}
            >
              Save changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
