"use client";

import {
  AlertCircle,
  CheckCircle2,
  Info,
  Lightbulb,
  UploadCloud,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormMessage } from "@/components/form/form-message";
import { Button } from "@/components/ui/button";
import {
  inMegabytes,
  mediaRules,
  photoSize,
  type MediaKind,
} from "@/lib/files/rules";
import { uploadMedia } from "@/lib/profile/upload";
import { cn } from "@/lib/utils";
import { PhotoCropper } from "./photo-cropper";

const tips = {
  photo: "Choose a bright, clear photo where your face is easy to recognise.",
  video:
    "Briefly introduce yourself, the subjects you teach, your experience and your teaching style.",
};

/** Pick a file, check how it looks, then upload it. */
export function MediaUploader({
  kind,
  galleryHref,
}: {
  kind: MediaKind;
  galleryHref: string;
}) {
  const router = useRouter();
  const { accept, formats, maxBytes, limit } = mediaRules[kind];
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(
    null,
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [isOver, setIsOver] = useState(false);
  /** How much has been sent. Null when nothing is being uploaded. */
  const [percent, setPercent] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isBusy = percent !== null;

  useEffect(() => {
    if (picked) return () => URL.revokeObjectURL(picked.url);
  }, [picked]);

  async function pick(file: File | undefined) {
    if (!file || isBusy) return;
    setProblem(null);
    const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
    const isKnown = accept
      .split(",")
      .some((each) => each === file.type || each === extension);
    if (!isKnown) {
      setProblem(`Please choose a ${formats} ${kind}.`);
    } else if (file.size > maxBytes) {
      setProblem(
        `That ${kind} is too large. The most is ${inMegabytes(maxBytes)}.`,
      );
    } else if (kind === "photo" && !(await isLargeEnough(file))) {
      setProblem(
        `We could not use that photo. It must be at least ${photoSize.min} by ${photoSize.min} pixels.`,
      );
    } else {
      setPicked({ file, url: URL.createObjectURL(file) });
    }
  }

  async function upload() {
    if (!picked) return;
    setProblem(null);
    setPercent(0);
    const file =
      kind === "photo" ? await toJpeg(canvasRef.current) : picked.file;
    const failure = file
      ? await uploadMedia(kind, file, setPercent)
      : "Unable to crop your photo. Please try another.";
    if (failure) {
      setProblem(failure);
      setPercent(null);
    } else {
      router.push(`${galleryHref}?added=1`);
    }
  }

  return (
    <>
      {kind === "video" ? <VideoRules limit={limit} /> : null}

      {picked && kind === "photo" ? (
        <PhotoCropper key={picked.url} url={picked.url} canvasRef={canvasRef} />
      ) : null}
      {picked && kind === "video" ? (
        <section className="space-y-4 rounded-xl border bg-[#f8fbff] p-4">
          <h2 className="text-lg font-semibold">Preview your video</h2>
          <video
            src={picked.url}
            controls
            playsInline
            className="max-h-[460px] w-full rounded-lg border bg-black object-contain"
          />
        </section>
      ) : null}

      <div>
        <input
          id="media-file"
          type="file"
          accept={accept}
          disabled={isBusy}
          className="peer sr-only"
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            // So that picking the same file again still counts.
            event.target.value = "";
          }}
        />
        <label
          htmlFor="media-file"
          onDragOver={(event) => {
            event.preventDefault();
            setIsOver(true);
          }}
          onDragLeave={() => setIsOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsOver(false);
            void pick(event.dataTransfer.files[0]);
          }}
          className={cn(
            "flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center peer-focus-visible:ring-3 peer-focus-visible:ring-ring",
            isOver ? "border-primary bg-[#eaf4ff]" : "border-[#b9d4f3]",
          )}
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-[#eaf4ff] text-primary">
            <UploadCloud className="size-9" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold">
            {picked
              ? `Choose a different ${kind}`
              : `Drag and drop a ${kind} here, or click to choose a file`}
          </span>
          <span className="text-brand-slate">
            {formats}, up to {inMegabytes(maxBytes)}
          </span>
        </label>
      </div>

      {problem ? <FormMessage kind="error">{problem}</FormMessage> : null}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-3 text-sm leading-6">
          <Lightbulb
            className="mt-0.5 size-5 shrink-0 text-brand-teal-dark"
            aria-hidden="true"
          />
          <span>
            <span className="font-semibold">Tip:</span> {tips[kind]}
          </span>
        </p>
        <Button
          className="min-w-36"
          disabled={!picked || isBusy}
          onClick={upload}
        >
          {percent === null
            ? "Upload"
            : percent < 100
              ? `Uploading ${percent}%`
              : "Checking…"}
        </Button>
      </div>
    </>
  );
}

async function isLargeEnough(file: File): Promise<boolean> {
  try {
    const { width, height } = await createImageBitmap(file);
    return Math.min(width, height) >= photoSize.min;
  } catch {
    return false;
  }
}

const toJpeg = (canvas: HTMLCanvasElement | null) =>
  new Promise<Blob | null>((resolve) =>
    canvas ? canvas.toBlob(resolve, "image/jpeg", 0.92) : resolve(null),
  );

function VideoRules({ limit }: { limit: number }) {
  const rules = [
    `You can upload up to ${limit} videos in total.`,
    "Length: 30 seconds to 2 minutes (45 to 90 seconds is best).",
    "Record in a quiet, well-lit space with your face clearly visible.",
    "Make sure your audio is clear and easy to understand.",
  ];
  const avoid = [
    "Phone numbers, email addresses, websites or social media handles.",
    "Other people in the video.",
    "Music or background noise that makes speech hard to hear.",
    "Logos, watermarks or misleading claims.",
  ];
  return (
    <>
      <div className="grid gap-6 rounded-xl border p-6 lg:grid-cols-2 lg:gap-10">
        <section>
          <h2 className="font-semibold">Video rules</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-brand-slate">
            {rules.map((rule) => (
              <li key={rule} className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 size-5 shrink-0 text-brand-teal-dark"
                  aria-hidden="true"
                />
                {rule}
              </li>
            ))}
          </ul>
        </section>
        <section className="lg:border-l lg:pl-10">
          <h2 className="flex items-center gap-3 font-semibold">
            <AlertCircle
              className="size-5 text-destructive"
              aria-hidden="true"
            />
            Please do not include
          </h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-6 text-brand-slate marker:text-destructive">
            {avoid.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="flex items-start gap-3 rounded-xl border border-[#b9d4f3] bg-[#f8fbff] p-4 text-sm leading-6">
        <Info
          className="mt-0.5 size-5 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span>
          <span className="font-semibold">Review process:</span> our team
          watches every video before others can see it.
        </span>
      </p>
    </>
  );
}
