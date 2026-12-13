import axios from "axios";

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  if (!error.response) {
    return "Unable to connect to the server. Check your internet connection and try again.";
  }

  const status = error.response.status;
  const responseMessage = error.response.data?.message;

  if (status === 401) {
    return fallback;
  }

  if (status === 403) {
    return "You don't have permission to perform this action.";
  }

  if (status === 404) {
    return "We couldn't find what you're looking for.";
  }

  if (status >= 500) {
    return "Something went wrong on our end. Please try again shortly.";
  }

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(". ");
  }

  if (typeof responseMessage === "string" && responseMessage.trim()) {
    return responseMessage;
  }

  return fallback;
}
