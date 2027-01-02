"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { LevelOptions, levelNamesOf } from "@/components/level-options";
import { LocationBox } from "@/components/search/location-box";
import { SubjectSearch } from "@/components/subject-search";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ukToday } from "@/lib/availability";
import {
  sortOf,
  sorts,
  subjectSlug,
  tutorSearchHref,
  type Sort,
  type TutorSearch,
} from "@/lib/search/criteria";
import type { SubjectCatalogue } from "@/lib/subjects";
import { ActiveFilters } from "./active-filters";
import { activeFilters } from "./filter-words";
import { TutorFilters } from "./tutor-filters";

const labelClass = "mb-1.5 block text-sm font-medium text-brand-ink";

/** Every choice is kept in the address, so a search can be shared or saved. */
export function TutorSearchForm({
  search,
  catalogue: { subjects, levelGroups },
  locationProblem,
}: {
  /** What the results on the page are for. */
  search: TutorSearch;
  catalogue: SubjectCatalogue;
  locationProblem?: string;
}) {
  const id = useId();
  const router = useRouter();
  const [isSearching, startSearch] = useTransition();
  const [draft, setDraft] = useState(search);
  const [isSubjectUnknown, setIsSubjectUnknown] = useState(false);

  // Follow the address when it changes, such as with the back button.
  const href = tutorSearchHref(search);
  const [shownHref, setShownHref] = useState(href);
  if (href !== shownHref) {
    setShownHref(href);
    setDraft(search);
    setIsSubjectUnknown(false);
  }

  const change = (changes: Partial<TutorSearch>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const go = (wanted: TutorSearch) =>
    startSearch(() => router.push(tutorSearchHref({ ...wanted, page: 1 })));

  const subject =
    subjects.find(({ name }) => subjectSlug(name) === draft.subject) ?? null;
  const groups = subject
    ? levelGroups.filter(({ code }) => subject.groupCodes.includes(code))
    : levelGroups;
  const levelNames = levelNamesOf(groups);

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const box = event.currentTarget.elements.namedItem(`${id}-subject`);
    if (!subject && box instanceof HTMLInputElement && box.value.trim()) {
      setIsSubjectUnknown(true);
      box.focus();
      return;
    }
    go(draft);
  }

  return (
    <div className="space-y-5 rounded-xl border bg-card p-5 shadow-[0_16px_48px_rgba(8,24,35,0.08)] md:p-6">
      <form
        id={`${id}-form`}
        // Before the page's scripts arrive, this keeps a postcode out of the address.
        method="post"
        onSubmit={submit}
        noValidate
        role="search"
        aria-label="Tutors"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_auto]"
      >
        <div>
          <label className={labelClass} htmlFor={`${id}-subject`}>
            Subject
          </label>
          <SubjectSearch
            key={`${shownHref} ${search.subject}`}
            id={`${id}-subject`}
            subjects={subjects}
            value={subject}
            onChange={(next) => {
              setIsSubjectUnknown(false);
              change({
                subject: next ? subjectSlug(next.name) : null,
                level: null,
              });
            }}
            placeholder="Start typing a subject"
            aria-invalid={isSubjectUnknown}
            aria-describedby={
              isSubjectUnknown ? `${id}-subject-problem` : undefined
            }
          />
          {isSubjectUnknown ? (
            <p
              id={`${id}-subject-problem`}
              className="mt-1 text-sm text-destructive"
            >
              Select a subject from the list.
            </p>
          ) : null}
        </div>

        <div>
          <label className={labelClass} htmlFor={`${id}-level`}>
            Level
          </label>
          <Select
            value={draft.level ?? "all"}
            onValueChange={(level) =>
              change({ level: level === "all" ? null : level })
            }
          >
            <SelectTrigger id={`${id}-level`}>
              <SelectValue className="truncate">
                {(value: string) => levelNames.get(value) ?? "All levels"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <LevelOptions groups={groups} hasAll />
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className={labelClass} htmlFor={`${id}-location`}>
            Enter Location
          </label>
          <LocationBox
            id={`${id}-location`}
            placeholder="Postcode or town"
            onlineLabel="Tutor online"
            placeLabel="Enter location"
            isOnline={draft.isOnline}
            location={draft.location}
            onChange={change}
            problem={locationProblem}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor={`${id}-starting`}>
            Lesson Starting
          </label>
          <Input
            id={`${id}-starting`}
            type="date"
            min={ukToday()}
            value={draft.starting}
            onChange={(event) => change({ starting: event.target.value })}
          />
        </div>

        <Button
          type="submit"
          disabled={isSearching}
          className="w-full sm:col-span-2 lg:col-span-1 lg:mt-[1.625rem] lg:min-w-32"
        >
          <Search aria-hidden="true" />
          {isSearching ? "Searching…" : "Search"}
        </Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TutorFilters
          formId={`${id}-form`}
          draft={draft}
          change={change}
          activeCount={activeFilters(search).length}
        />
        <Select
          value={sortOf(search)}
          onValueChange={(sort) => go({ ...search, sort: sort as Sort })}
        >
          <SelectTrigger aria-label="Sort by" className="w-full gap-2 sm:w-56">
            <SelectValue>
              {(value: Sort) =>
                sorts.find((sort) => sort.value === value)?.label
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {sorts
              // Without a place there is nothing to measure from.
              .filter(({ value }) => value !== "distance" || search.location)
              .map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
      <ActiveFilters search={search} />
    </div>
  );
}
