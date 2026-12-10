import { cloneElement, useId } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

export default function FormField({ id, label, hint, error, children }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = [hint && inputId + "-hint", error && inputId + "-error"]
    .filter(Boolean)
    .join(" ");

  return (
    <Field
      data-invalid={Boolean(error)}
      data-disabled={children.props.disabled}
    >
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      {cloneElement(children, {
        id: inputId,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {hint && (
        <FieldDescription id={inputId + "-hint"}>{hint}</FieldDescription>
      )}
      {error && <FieldError id={inputId + "-error"}>{error}</FieldError>}
    </Field>
  );
}
