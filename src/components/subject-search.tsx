"use client";

import { type KeyboardEvent, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { matchSubjects, type Subject } from "@/lib/subjects";
import { cn } from "@/lib/utils";

/** A box that suggests subjects while typing. Give it a new `key` to reset. */
export function SubjectSearch({
  id,
  subjects,
  value,
  onChange,
  ...input
}: {
  id: string;
  subjects: Subject[];
  /** Null until one of the suggestions is chosen. */
  value: Subject | null;
  onChange: (subject: Subject | null) => void;
  placeholder: string;
  className?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [text, setText] = useState(value?.name ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const suggestions = useMemo(
    () => matchSubjects(subjects, text),
    [subjects, text],
  );
  const showSuggestions = open && suggestions.length > 0;
  const hasNoMatch = open && suggestions.length === 0 && text.trim().length > 1;

  function changeText(next: string) {
    setText(next);
    setActive(0);
    setOpen(true);
    onChange(null);
  }

  function choose(subject: Subject) {
    setText(subject.name);
    setOpen(false);
    onChange(subject);
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions) return;
    const { length } = suggestions;
    if (event.key === "ArrowDown") setActive((active + 1) % length);
    else if (event.key === "ArrowUp") setActive((active + length - 1) % length);
    else if (event.key === "Enter") choose(suggestions[active]);
    else if (event.key === "Escape") setOpen(false);
    else return;
    event.preventDefault();
  }

  return (
    <div className="relative">
      <Input
        {...input}
        id={id}
        value={text}
        onChange={(event) => changeText(event.target.value)}
        onFocus={() => setOpen(!value)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKey}
        role="combobox"
        aria-expanded={showSuggestions}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={
          showSuggestions ? `${id}-option-${active}` : undefined
        }
        autoComplete="off"
      />
      {showSuggestions ? (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Subjects"
          className="absolute z-30 mt-2 max-h-60 w-full overflow-y-auto rounded-2xl border bg-white p-1 shadow-lg"
          // Keeps the focus in the box while the list is clicked or scrolled.
          onMouseDown={(event) => event.preventDefault()}
        >
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={`${id}-option-${index}`}
              ref={(item) => {
                if (index === active)
                  item?.scrollIntoView({ block: "nearest" });
              }}
              role="option"
              aria-selected={index === active}
              className={cn(
                "cursor-pointer rounded-xl px-3 py-2 text-sm",
                index === active
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted",
              )}
              onClick={() => choose(suggestion)}
            >
              {suggestion.name}
            </li>
          ))}
        </ul>
      ) : null}
      {hasNoMatch ? (
        <p
          role="status"
          className="absolute z-30 mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm shadow-lg"
        >
          No subjects found.
        </p>
      ) : null}
    </div>
  );
}
