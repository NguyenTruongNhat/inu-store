function isMessage(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function getValidationErrors(error, fieldNames) {
  const fields = {};
  const unmatched = [];
  const errors = error?.errors;
  const entries = Array.isArray(errors)
    ? errors.map((entry) => [entry?.code, entry?.message])
    : Object.entries(errors && typeof errors === "object" ? errors : {});

  for (const [key, messages] of entries) {
    const message = Array.isArray(messages)
      ? messages.filter(isMessage).join(" ")
      : messages;
    if (!isMessage(message)) continue;
    const fieldName =
      typeof key === "string" ? key.split(".").at(-1).toLowerCase() : "";
    const field = fieldNames.find((name) => name.toLowerCase() === fieldName);
    if (field) {
      fields[field] ??= message;
    } else {
      unmatched.push(message);
    }
  }

  return {
    fields,
    message:
      unmatched.join(" ") ||
      (Object.keys(fields).length ? "" : (error?.message ?? "")),
  };
}
