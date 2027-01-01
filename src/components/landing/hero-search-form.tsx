"use client";

import { ChevronDown, Search } from "lucide-react";
import { useId, useState } from "react";
import { SubjectSearch } from "@/components/subject-search";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { primaryCtaClass } from "@/lib/landing/cta-styles";
import { levelKey, type Subject, type SubjectCatalogue } from "@/lib/subjects";
import { cn } from "@/lib/utils";

const labelClass = "mb-2 block text-sm font-semibold text-muted-foreground";
const controlClass =
  "h-14 rounded-2xl border-border bg-background shadow-none focus-visible:ring-2 focus-visible:ring-ring";

export function HeroSearchForm({ catalogue }: { catalogue: SubjectCatalogue }) {
  const id = useId();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const [postcode, setPostcode] = useState("");

  const groups = catalogue.levelGroups.filter((group) =>
    subject?.groupCodes.includes(group.code),
  );
  const levelNames = new Map(
    groups.flatMap(({ code, levels }) =>
      levels.map(({ position, name }) => [levelKey(code, position), name]),
    ),
  );
  const hasSeveralLevels = levelNames.size > 1;
  if (hasSeveralLevels) levelNames.set("all", "All levels");

  const postcodeLength = postcode.trim().length;
  const ready =
    subject &&
    level &&
    (online || (postcodeLength >= 3 && postcodeLength <= 11));

  function changeSubject(next: Subject | null) {
    setSubject(next);
    setLevel(null);
  }

  return (
    <form
      className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-end lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1.15fr)_auto]"
      // The results page is not built yet, so searching stays here.
      onSubmit={(event) => event.preventDefault()}
      noValidate
    >
      <div>
        <label className={labelClass} htmlFor={`${id}-subject`}>
          Subject
        </label>
        <SubjectSearch
          id={`${id}-subject`}
          className={cn(controlClass, "px-4")}
          subjects={catalogue.subjects}
          value={subject}
          onChange={changeSubject}
          placeholder="e.g. GCSE Maths"
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`${id}-level`}>
          Level
        </label>
        <Select value={level} onValueChange={setLevel} disabled={!subject}>
          <SelectTrigger
            id={`${id}-level`}
            className={cn(controlClass, "px-4")}
          >
            <SelectValue className="truncate">
              {(value: string | null) =>
                (value && levelNames.get(value)) ||
                (subject ? "Select your level" : "Select subject first")
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {hasSeveralLevels ? (
              <>
                <SelectItem value="all">All levels</SelectItem>
                <SelectSeparator />
              </>
            ) : null}
            {groups.map((group, index) => (
              <SelectGroup key={group.code}>
                {index > 0 ? <SelectSeparator /> : null}
                <SelectLabel>{group.name}</SelectLabel>
                {group.levels.map(({ position, name }) => (
                  <SelectItem
                    key={position}
                    value={levelKey(group.code, position)}
                  >
                    {name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className={labelClass} htmlFor={`${id}-location`}>
          Location / lesson mode
        </label>
        <div className="relative">
          <Input
            id={`${id}-location`}
            className={cn(controlClass, "px-3 pr-11")}
            placeholder="e.g. London postcode"
            autoComplete="off"
            value={online ? "Online tutors only" : postcode}
            readOnly={online}
            onChange={(event) => setPostcode(event.target.value)}
          />
          <DropdownMenu>
            <DropdownMenuTrigger
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-2xl text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label="Location mode"
            >
              <ChevronDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuRadioGroup
                value={online ? "online" : "postcode"}
                onValueChange={(value) => {
                  setOnline(value === "online");
                  setPostcode("");
                }}
              >
                <DropdownMenuRadioItem value="postcode" closeOnClick>
                  Use a postcode
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="online" closeOnClick>
                  Online tutors only
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className={cn("w-full lg:min-w-[13.5rem]", primaryCtaClass)}
        disabled={!ready}
      >
        <Search />
        Search tutors
      </Button>
    </form>
  );
}
