"use client";

import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

/** Two handles on one line, for choosing from one value to another. */
function RangeSlider({
  className,
  labels,
  format,
  ...props
}: Omit<SliderPrimitive.Root.Props<number[]>, "format"> & {
  /** What each handle is called. */
  labels: [string, string];
  format: (value: number) => string;
}) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn("w-full", className)}
      {...props}
    >
      {/* The padding keeps the handles inside at either end. */}
      <SliderPrimitive.Control className="flex w-full touch-none items-center px-2.5 py-3 select-none">
        <SliderPrimitive.Track className="h-2 w-full rounded-full bg-border select-none">
          <SliderPrimitive.Indicator className="rounded-full bg-primary select-none" />
          {labels.map((label, index) => (
            <SliderPrimitive.Thumb
              key={label}
              index={index}
              aria-label={label}
              getAriaValueText={(_, value) => format(value)}
              className="size-5 rounded-full border-2 border-primary bg-card shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            />
          ))}
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { RangeSlider };
