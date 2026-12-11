import { getValidationErrors } from "@/lib/formErrors.js";

export function useApiFormErrors({
  setError,
  fields,
  getMessage,
  conflictField,
}) {
  return function handleApiError(error) {
    const message = getMessage(error ?? {});
    setError("root", { message });

    const { fields: fieldErrors } = getValidationErrors(error, fields);
    if (error?.status === 409 && fields.includes(conflictField)) {
      fieldErrors[conflictField] ??= message;
    }

    for (const [field, message] of Object.entries(fieldErrors)) {
      setError(field, { message });
    }
  };
}
