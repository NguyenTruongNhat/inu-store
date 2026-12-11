import { ApiError, apiRequest } from "@/lib/api.js";
import { getValidationErrors } from "@/lib/formErrors.js";

const registerRoute = "/api/v1/Auth/Register";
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
