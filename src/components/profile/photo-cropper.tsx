"use client";

import { RotateCcw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  centerCrop,
  convertToPixelCrop,
  makeAspectCrop,
  ReactCrop,
  type PercentCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Button } from "@/components/ui/button";
import { photoSize } from "@/lib/files/rules";

/** Crops, zooms and turns a photo. The result is drawn on `canvasRef`. */
export function PhotoCropper({
  url,
  canvasRef,
}: {
  url: string;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [crop, setCrop] = useState<PercentCrop>();
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (image && canvas && crop?.width) draw(image, canvas, crop, zoom, turn);
  }, [canvasRef, crop, zoom, turn]);

  const tools = [
    { label: "Rotate left", icon: RotateCcw, use: () => setTurn(turn - 5) },
    { label: "Rotate right", icon: RotateCw, use: () => setTurn(turn + 5) },
    {
      label: "Zoom out",
      icon: ZoomOut,
      use: () => setZoom(Math.max(0.5, zoom - 0.1)),
    },
    {
      label: "Zoom in",
      icon: ZoomIn,
      use: () => setZoom(Math.min(4, zoom + 0.1)),
    },
  ];

  return (
    <section className="space-y-4 rounded-xl border bg-[#f8fafc] p-4">
      <h2 className="text-lg font-semibold">Adjust your photo</h2>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <div className="flex justify-center overflow-hidden rounded-md border bg-card p-2">
            <ReactCrop
              crop={crop}
              onChange={(_, percent) => setCrop(percent)}
              aspect={1}
              minWidth={64}
              keepSelection
              // Its border would otherwise never stop moving.
              className="[&_.ReactCrop\\_\\_crop-selection]:animate-none!"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a file on this computer */}
              <img
                ref={imageRef}
                src={url}
                alt="The photo you chose"
                onLoad={({ currentTarget: { width, height } }) =>
                  setCrop(
                    centerCrop(
                      makeAspectCrop(
                        width > height
                          ? { unit: "%", height: 90 }
                          : { unit: "%", width: 90 },
                        1,
                        width,
                        height,
                      ),
                      width,
                      height,
                    ),
                  )
                }
                style={{ transform: `scale(${zoom}) rotate(${turn}deg)` }}
                className="max-h-[420px] max-w-full"
              />
            </ReactCrop>
          </div>
          <div className="flex flex-wrap gap-2">
            {tools.map(({ label, icon: Icon, use }) => (
              <Button
                key={label}
                size="sm"
                variant="outline"
                className="text-brand-teal-dark"
                onClick={use}
              >
                <Icon aria-hidden="true" />
                {label}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Photo preview</h3>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="How your photo will look"
            className="aspect-square w-full max-w-72 rounded-2xl border bg-card"
          />
        </div>
      </div>
    </section>
  );
}

/** Draws what is inside the square, as it looks on the page. */
function draw(
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  percent: PercentCrop,
  zoom: number,
  turn: number,
) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const crop = convertToPixelCrop(percent, width, height);
  const size = Math.round(
    Math.min(photoSize.max, Math.max(photoSize.min, crop.width)),
  );
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.fillStyle = "white";
  context.fillRect(0, 0, size, size);
  context.imageSmoothingQuality = "high";
  context.scale(size / crop.width, size / crop.height);
  context.translate(width / 2 - crop.x, height / 2 - crop.y);
  context.rotate((turn * Math.PI) / 180);
  context.scale(zoom, zoom);
  context.drawImage(image, -width / 2, -height / 2);
}
