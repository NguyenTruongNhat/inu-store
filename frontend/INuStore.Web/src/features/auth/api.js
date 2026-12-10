import { ApiError, apiRequest } from "@/lib/api.js";

export const registerRoute = "/api/v1/Auth/Register";
const registrationFields = ["userName", "email", "password"];
const conflictFields = {
  "Username already exists.": "userName",
  "Email is already used by two accounts.": "email",
};

export async function registerAccount(body) {
  const { data, status } = await apiRequest(registerRoute, {
    method: "POST",
    body,
    includeResponse: true,
  });

  if (data?.isSuccess !== true) {
    throw new ApiError(
      "The API returned an unexpected registration response.",
      { status },
    );
  }

  return { status };
}

export function getRegistrationErrors(error) {
  if (!(error instanceof ApiError)) {
    return { fields: {}, message: "Registration failed. Please try again." };
  }

  const conflictField = error.status === 409 && conflictFields[error.message];
  if (registrationFields.includes(conflictField)) {
    return { fields: { [conflictField]: error.message }, message: "" };
  }

  if (error.status !== 400) {
    return { fields: {}, message: error.message };
  }

  return getValidationErrors(error, registrationFields);
}

export function getValidationErrors(error, fieldNames) {
  const fields = {};
  const unmatched = [];
  const entries = Array.isArray(error.errors)
    ? error.errors.map((entry) => [entry?.code, entry?.message])
    : Object.entries(error.errors ?? {}).map(([key, messages]) => [
        key,
        Array.isArray(messages) ? messages.join(" ") : messages,
      ]);

  for (const [key, message] of entries) {
    if (typeof message !== "string" || !message) continue;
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
      unmatched.join(" ") || (Object.keys(fields).length ? "" : error.message),
  };
}
