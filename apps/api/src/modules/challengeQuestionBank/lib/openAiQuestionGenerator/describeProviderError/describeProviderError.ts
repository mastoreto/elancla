const MAX_MESSAGE_LENGTH = 200;

/**
 * A reason the pastoral can read for an error thrown by the OpenAI SDK. It never repeats the
 * provider's raw message for the cases we know (that text can echo parts of a key).
 */
export function describeProviderError(error: unknown): string {
  const status = (error as { status?: unknown } | null)?.status;
  if (status === 401 || status === 403) {
    return "OpenAI rejected the API key; check OPENAI_API_KEY";
  }
  if (status === 429)
    return "OpenAI rate limit or quota reached; try again later";
  if (typeof status === "number" && status >= 500) {
    return "OpenAI is not available right now; try again later";
  }
  if (typeof status === "number")
    return `OpenAI rejected the request (status ${status})`;
  if ((error as { name?: unknown } | null)?.name === "APIConnectionError") {
    return "OpenAI could not be reached";
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, MAX_MESSAGE_LENGTH);
}
