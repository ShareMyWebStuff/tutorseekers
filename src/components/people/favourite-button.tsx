"use client";

import { Heart, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { roundButton } from "@/components/profile/round-button";
import { Button } from "@/components/ui/button";
import { saveFavourite } from "@/lib/profile/client";
import { cn } from "@/lib/utils";

type Props = { tutorId: string; name: string; className?: string };

/** Saves a tutor for later, or stops saving them. */
export function FavouriteButton({
  tutorId,
  name,
  isFavourite,
  className,
}: Props & { isFavourite: boolean }) {
  const { isSaved, save, isBusy, problem } = useFavourite(tutorId, isFavourite);
  return (
    <div className={cn("relative size-10", className)}>
      <button
        type="button"
        onClick={() => save(!isSaved)}
        disabled={isBusy}
        aria-label={
          isSaved
            ? `Remove ${name} from favourites`
            : `Add ${name} to favourites`
        }
        className={cn(roundButton, "disabled:opacity-60")}
      >
        <Heart
          className={cn("size-4", isSaved && "fill-current")}
          aria-hidden="true"
        />
      </button>
      <Problem text={problem} />
    </div>
  );
}

/** On the list of favourites, which the tutor then leaves. */
export function RemoveFavourite({ tutorId, name, className }: Props) {
  const { isSaved, save, isBusy, problem } = useFavourite(tutorId, true);
  return (
    <div className={cn("relative", className)}>
      <Button
        variant="outline"
        className="w-full border-border text-brand-ink"
        disabled={isBusy || !isSaved}
        onClick={() => save(false)}
      >
        <Trash2 aria-hidden="true" />
        Remove
        <span className="sr-only"> {name} from favourites</span>
      </Button>
      <Problem text={problem} />
    </div>
  );
}

function useFavourite(tutorId: string, isFavourite: boolean) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(isFavourite);
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  async function save(wanted: boolean) {
    setProblem(null);
    setIsSaving(true);
    const message = await saveFavourite({ tutorId, isFavourite: wanted });
    setIsSaving(false);
    if (message) return setProblem(message);
    setIsSaved(wanted);
    // Also makes the browser forget older copies of the lists.
    startRefresh(() => router.refresh());
  }
  return { isSaved, save, isBusy: isSaving || isRefreshing, problem };
}

function Problem({ text }: { text: string | null }) {
  return text ? (
    <p
      role="alert"
      className="absolute top-full right-0 z-10 mt-2 w-52 rounded-lg border border-destructive bg-card p-3 text-sm text-destructive shadow-sm"
    >
      {text}
    </p>
  ) : null;
}
