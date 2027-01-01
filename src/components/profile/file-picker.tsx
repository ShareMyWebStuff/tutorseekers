import { UploadCloud } from "lucide-react";
import { useState } from "react";
import { inMegabytes } from "@/lib/files/rules";
import { cn } from "@/lib/utils";

type Rules = { accept: string; formats: string; maxBytes: number };

/** What is wrong with a file someone picked. The server looks inside it later. */
export function fileProblem(
  file: File,
  noun: string,
  { accept, formats, maxBytes }: Rules,
): string | null {
  const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
  const isKnown = accept
    .split(",")
    .some((each) => each === file.type || each === extension);
  if (!isKnown) return `Please choose a ${formats} ${noun}.`;
  if (file.size > maxBytes) {
    return `That ${noun} is too large. The most is ${inMegabytes(maxBytes)}.`;
  }
  return null;
}

/** A box to drop a file on, or to click to choose one. */
export function FilePicker({
  id,
  title,
  rules,
  disabled,
  describedBy,
  multiple = false,
  onPick,
}: {
  id: string;
  title: string;
  rules: Rules;
  disabled?: boolean;
  describedBy?: string;
  multiple?: boolean;
  onPick: (...files: [File, ...File[]]) => void;
}) {
  const [isOver, setIsOver] = useState(false);
  const pick = (files: FileList | null) => {
    const [first, ...others] = files ?? [];
    if (first && !disabled) onPick(first, ...(multiple ? others : []));
  };
  return (
    <div>
      <input
        id={id}
        type="file"
        multiple={multiple}
        accept={rules.accept}
        disabled={disabled}
        aria-describedby={describedBy}
        className="peer sr-only"
        onChange={(event) => {
          pick(event.target.files);
          // So that picking the same file again still counts.
          event.target.value = "";
        }}
      />
      <label
        htmlFor={id}
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsOver(false);
          pick(event.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center peer-focus-visible:ring-3 peer-focus-visible:ring-ring",
          isOver ? "border-primary bg-[#eaf4ff]" : "border-[#b9d4f3]",
        )}
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-[#eaf4ff] text-primary">
          <UploadCloud className="size-9" aria-hidden="true" />
        </span>
        <span className="text-lg font-semibold">{title}</span>
        <span className="text-brand-slate">
          {rules.formats}, up to {inMegabytes(rules.maxBytes)}
        </span>
      </label>
    </div>
  );
}
