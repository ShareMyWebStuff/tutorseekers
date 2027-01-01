"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** A password box with a button to show what was typed. */
function PasswordInput({
  className,
  toggleName = "password",
  ...props
}: Omit<ComponentProps<"input">, "type"> & {
  /** What the button calls it, such as "repeat password". */
  toggleName?: string;
}) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOffIcon : EyeIcon;
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={cn("pr-11", className)}
      />
      <button
        type="button"
        // Keeps the cursor in the box.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setVisible(!visible)}
        tabIndex={-1}
        aria-label={`${visible ? "Hide" : "Show"} ${toggleName}`}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
      >
        <Icon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export { PasswordInput };
