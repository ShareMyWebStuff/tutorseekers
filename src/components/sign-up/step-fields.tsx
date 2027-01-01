import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** The sign-up and sign-in controls, styled as on the original site. */

type Shared = {
  id: string;
  label: string;
  /** Shows the label inside the empty box instead of above it. */
  labelInside?: boolean;
  hint?: string;
  error?: string;
};

// The original marks an error with its message alone, not a red box.
const boxStyle =
  "px-3 text-sm shadow-none focus-visible:border-border focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-border aria-invalid:ring-2 aria-invalid:ring-transparent aria-invalid:focus-visible:ring-ring";

/** Links the hint and error to the control, for screen readers. */
const describe = ({ id, hint, error }: Shared) => ({
  "aria-invalid": Boolean(error),
  "aria-describedby":
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
    undefined,
});

function StepField({
  id,
  label,
  labelInside,
  hint,
  error,
  children,
}: Shared & { children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className={labelInside ? "sr-only" : undefined}>
        {label}
      </Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function StepTextField({
  label,
  labelInside,
  hint,
  error,
  ...input
}: Shared & ComponentProps<"input">) {
  const shared = { id: input.id, label, labelInside, hint, error };
  return (
    <StepField {...shared}>
      <Input
        placeholder={labelInside ? label : undefined}
        {...input}
        {...describe(shared)}
        className={boxStyle}
      />
    </StepField>
  );
}

export function StepPasswordField({
  label,
  labelInside,
  hint,
  error,
  ...input
}: Shared & ComponentProps<"input">) {
  const shared = { id: input.id, label, labelInside, hint, error };
  return (
    <StepField {...shared}>
      <PasswordInput
        placeholder={labelInside ? label : undefined}
        {...input}
        {...describe(shared)}
        toggleName={label.toLowerCase()}
        className={boxStyle}
      />
    </StepField>
  );
}

export type StepOption = { value: string; label: string };

/** Starts at "Not Selected", or `emptyLabel`, which is an empty value. */
export function StepSelectField({
  options,
  emptyLabel = "Not Selected",
  value,
  onChange,
  ...shared
}: Shared & {
  options: readonly StepOption[];
  emptyLabel?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const items = [{ value: "", label: emptyLabel }, ...options];
  return (
    <StepField {...shared}>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => onChange(next ?? "")}
      >
        <SelectTrigger id={shared.id} {...describe(shared)}>
          <SelectValue className="truncate" />
        </SelectTrigger>
        <SelectContent className="max-h-[min(20rem,var(--available-height))] min-w-32">
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </StepField>
  );
}
