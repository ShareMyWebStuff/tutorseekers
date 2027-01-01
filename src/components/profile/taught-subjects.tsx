"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatRate, formatRateRange } from "@/lib/profile/rates";
import type { TaughtSubject } from "@/lib/profile/teaching";
import { cn } from "@/lib/utils";
import { SubjectIcon } from "./subject-icon";

const columns =
  "grid grid-cols-[minmax(0,1fr)_4.25rem_3.5rem] gap-2 md:grid-cols-[minmax(0,1fr)_5rem_5rem] md:gap-3";
const wideColumns =
  "md:grid md:grid-cols-[minmax(0,1fr)_6.5rem_6.5rem_7.5rem] md:gap-3";

/** What a tutor teaches. A phone always shows the levels. */
export function TaughtSubjects({ subjects }: { subjects: TaughtSubject[] }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div
        aria-hidden="true"
        className={cn(
          "hidden border-b bg-[#eef4fa] px-4 py-3 text-sm font-semibold",
          wideColumns,
        )}
      >
        <span>Subject</span>
        <span className="text-right">In-person</span>
        <span className="text-right">Online</span>
      </div>
      <ul className="divide-y">
        {subjects.map((subject) => (
          <Subject key={subject.id} subject={subject} />
        ))}
      </ul>
    </div>
  );
}

function Subject({
  subject: { id, name, levels },
}: {
  subject: TaughtSubject;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const levelsId = `subject-${id}-levels`;
  return (
    <li className="p-4">
      <div className={cn("items-center", wideColumns)}>
        <div className="flex min-w-0 items-center gap-3">
          <SubjectIcon subject={name} />
          <div className="min-w-0">
            <h3 className="font-semibold break-words">{name}</h3>
            <p className="mt-1 text-xs text-brand-slate max-md:hidden">
              {levels.length} {levels.length === 1 ? "level" : "levels"}
            </p>
          </div>
        </div>
        <p className="text-right text-sm font-medium max-md:hidden">
          <span className="sr-only">In-person: </span>
          {formatRateRange(levels.map((level) => level.inPersonPence))}
        </p>
        <p className="text-right text-sm font-medium max-md:hidden">
          <span className="sr-only">Online: </span>
          {formatRateRange(levels.map((level) => level.onlinePence))}
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-end text-brand-teal-dark max-md:hidden"
          aria-expanded={isOpen}
          aria-controls={levelsId}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? "Hide levels" : "Show levels"}
          <span className="sr-only"> for {name}</span>
          {isOpen ? (
            <ChevronDown aria-hidden="true" />
          ) : (
            <ChevronRight aria-hidden="true" />
          )}
        </Button>
      </div>
      <div id={levelsId} className={cn("mt-4", !isOpen && "md:hidden")}>
        <table className="block text-sm">
          <thead className="block">
            <tr
              className={cn(
                columns,
                "rounded-t-lg bg-[#eef4fa] px-3 py-2 text-left",
              )}
            >
              <th scope="col" className="font-semibold">
                Level
              </th>
              <th scope="col" className="text-right font-semibold">
                In-person
              </th>
              <th scope="col" className="text-right font-semibold">
                Online
              </th>
            </tr>
          </thead>
          <tbody className="block divide-y rounded-b-lg border border-t-0">
            {levels.map((level) => (
              <tr key={level.key} className={cn(columns, "px-3 py-2")}>
                <td className="break-words">{level.name}</td>
                <td className="text-right font-medium">
                  {formatRate(level.inPersonPence)}
                </td>
                <td className="text-right font-medium">
                  {formatRate(level.onlinePence)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </li>
  );
}
