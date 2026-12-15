import { PasswordInput } from "@/components/common/PasswordInput";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** A labelled input with its mistake shown below it. `aside` sits beside the label. */
export function AuthField({ id, label, error, aside, type = "text", ...props }) {
  const Control = type === "password" ? PasswordInput : Input;

  return (
    <Field data-invalid={error ? "true" : undefined}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {aside}
      </div>
      <Control
        id={id}
        {...(type === "password" ? {} : { type })}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}
