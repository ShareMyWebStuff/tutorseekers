"use client";

import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** A box for a place, with a menu for tutors who teach online instead. */
export function LocationBox({
  id,
  isOnline,
  location,
  onChange,
  placeholder,
  onlineLabel,
  placeLabel,
  problem,
  className,
}: {
  id: string;
  isOnline: boolean;
  location: string;
  onChange: (changes: { isOnline: boolean; location: string }) => void;
  placeholder: string;
  onlineLabel: string;
  placeLabel: string;
  problem?: string;
  className?: string;
}) {
  return (
    <>
      <div className="relative">
        <Input
          id={id}
          className={cn("pr-11", className)}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={60}
          value={isOnline ? onlineLabel : location}
          readOnly={isOnline}
          onChange={(event) =>
            onChange({ isOnline, location: event.target.value })
          }
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
        />
        <DropdownMenu>
          <DropdownMenuTrigger
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="Location mode"
          >
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuRadioGroup
              value={isOnline ? "online" : "place"}
              onValueChange={(value) =>
                onChange({ isOnline: value === "online", location: "" })
              }
            >
              <DropdownMenuRadioItem value="place" closeOnClick>
                {placeLabel}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="online" closeOnClick>
                {onlineLabel}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {problem ? (
        <p id={`${id}-problem`} className="mt-1 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
    </>
  );
}
