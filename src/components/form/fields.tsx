"use client";

import type { ComponentProps, ReactNode } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type Shared = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
};

/** Links the hint and error to the control, for screen readers. */
const describedBy = ({ id, hint, error }: Shared) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
  undefined;

function Wrapper({ children, ...shared }: Shared & { children: ReactNode }) {
  const { id, label, hint, error } = shared;
  return (
    <Field data-invalid={Boolean(error)} className="gap-2">
      <FieldLabel htmlFor={id} className="text-base text-foreground">
        {label}
      </FieldLabel>
      {hint ? (
        <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
      ) : null}
      {children}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  );
}

export function TextField({
  label,
  hint,
  error,
  ...input
}: Shared & ComponentProps<"input">) {
  const shared = { id: input.id, label, hint, error };
  return (
    <Wrapper {...shared}>
      <Input
        {...input}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(shared)}
      />
    </Wrapper>
  );
}
