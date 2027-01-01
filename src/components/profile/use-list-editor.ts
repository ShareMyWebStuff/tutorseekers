"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProfile } from "@/lib/profile/client";

type Result = { kind: "error" | "success"; text: string };

/**
 * For pages that add to and remove from a list. The list itself comes from the
 * server, so each change is saved and then the page is read again.
 */
export function useListEditor(profileHref: string) {
  const router = useRouter();
  const [result, setResult] = useState<Result | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();

  /** Answers whether it worked. */
  async function change(
    part: Parameters<typeof saveProfile>[0],
    values: object,
    success: string,
  ): Promise<boolean> {
    setResult(null);
    setIsSaving(true);
    const problem = await saveProfile(part, values);
    setIsSaving(false);
    if (problem) {
      setResult({ kind: "error", text: problem });
      return false;
    }
    setResult({ kind: "success", text: success });
    startRefresh(() => router.refresh());
    return true;
  }

  return {
    change,
    result,
    clearResult: () => setResult(null),
    isBusy: isSaving || isRefreshing,
    leave: () => router.push(profileHref),
  };
}
