"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { LevelOptions, levelNamesOf } from "@/components/level-options";
import { LocationBox } from "@/components/search/location-box";
import { SubjectSearch } from "@/components/subject-search";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { primaryCtaClass } from "@/lib/landing/cta-styles";
import { subjectSlug, tutorSearchHref } from "@/lib/search/criteria";
import type { Subject, SubjectCatalogue } from "@/lib/subjects";
import { cn } from "@/lib/utils";

const labelClass = "mb-2 block text-sm font-semibold text-muted-foreground";
const controlClass =
  "h-14 rounded-2xl border-border bg-background shadow-none focus-visible:ring-2 focus-visible:ring-ring";

export function HeroSearchForm({ catalogue }: { catalogue: SubjectCatalogue }) {
  const id = useId();
  const router = useRouter();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const [postcode, setPostcode] = useState("");

  const groups = catalogue.levelGroups.filter((group) =>
    subject?.groupCodes.includes(group.code),
  );
  const levelNames = levelNamesOf(groups);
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
      // Before the page's scripts arrive, this keeps a postcode out of the address.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        router.push(
          tutorSearchHref({
            subject: subjectSlug(subject.name),
            level: level === "all" ? null : level,
            isOnline: online,
            location: postcode,
          }),
        );
      }}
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
            <LevelOptions groups={groups} hasAll={hasSeveralLevels} />
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className={labelClass} htmlFor={`${id}-location`}>
          Location / lesson mode
        </label>
        <LocationBox
          id={`${id}-location`}
          className={cn(controlClass, "px-3")}
          placeholder="e.g. London postcode"
          onlineLabel="Online tutors only"
          placeLabel="Use a postcode"
          isOnline={online}
          location={postcode}
          onChange={(next) => {
            setOnline(next.isOnline);
            setPostcode(next.location);
          }}
        />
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
