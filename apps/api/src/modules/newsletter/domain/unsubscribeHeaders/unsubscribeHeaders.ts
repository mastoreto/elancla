/** RFC 2369 + RFC 8058: lets the mail client show an "Unsubscribe" button that works with one click. */
export function buildUnsubscribeHeaders(
  endpointUrl: string,
): Record<string, string> {
  return {
    "List-Unsubscribe": `<${endpointUrl}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
