"use client";

import type { ComponentProps, ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

type Shared = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
};

/** Links the hint and error to the control, for screen readers. */
const describedBy = ({ id, hint, error }: Shared) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
  undefined;

function Wrapper({ children, ...shared }: Shared & { children: ReactNode }) {
  const { id, label, hint, error, optional } = shared;
  return (
    <Field data-invalid={Boolean(error)} className="gap-2">
      <FieldLabel htmlFor={id} className="text-base text-foreground">
        {label}
        {optional ? (
          <span className="font-normal text-muted-foreground">(optional)</span>
        ) : null}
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
  optional,
  ...input
}: Shared & ComponentProps<"input">) {
  const shared = { id: input.id, label, hint, error, optional };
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

export function SelectField({
  label,
  hint,
  error,
  optional,
  children,
  ...select
}: Shared & Omit<ComponentProps<"select">, "size">) {
  const shared = { id: select.id, label, hint, error, optional };
  return (
    <Wrapper {...shared}>
      <NativeSelect
        {...select}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(shared)}
      >
        {children}
      </NativeSelect>
    </Wrapper>
  );
}

export function CheckField({
  id,
  label,
  error,
  checked,
  onChange,
}: Shared & { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div>
      <div className="flex min-h-11 items-start gap-3 py-2">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={onChange}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5"
        />
        <label htmlFor={id} className="leading-6">
          {label}
        </label>
      </div>
      {error ? (
        <FieldError id={`${id}-error`} className="pl-8">
          {error}
        </FieldError>
      ) : null}
    </div>
  );
}
