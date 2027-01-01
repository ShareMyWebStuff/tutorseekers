"use client";

import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { faqs } from "@/lib/faqs";

export function FaqList() {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = faqs.filter(({ question, answer }) =>
    `${question}\n${answer}`.toLowerCase().includes(query),
  );

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-[0_16px_48px_rgba(8,24,35,0.08)] sm:p-6">
      <Label htmlFor="faq-search" className="mb-2">
        Search FAQs
      </Label>
      <Input
        id="faq-search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search FAQs..."
        autoComplete="off"
      />
      <div className="mt-6">
        <p role="status" className="text-sm text-muted-foreground">
          {matches.length === 0 && "No FAQs found."}
        </p>
        <Accordion>
          {matches.map(({ question, answer }) => (
            <AccordionItem key={question}>
              <AccordionTrigger className="text-base font-semibold">
                {question}
              </AccordionTrigger>
              <AccordionContent className="leading-6 text-muted-foreground">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
