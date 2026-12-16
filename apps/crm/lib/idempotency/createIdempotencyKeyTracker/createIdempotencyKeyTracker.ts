export interface IdempotencyKeyTracker {
  /** The key to send with `body`: the same one while a retry repeats the same body. */
  keyFor: (body: unknown) => string;
}

/**
 * Keeps one `Idempotency-Key` per request body, so a retry after a dropped answer reuses the key
 * (the API then answers with the first result instead of registering a second entry) and an
 * edited form gets a new one (the same key with another body is a 422).
 */
export function createIdempotencyKeyTracker(
  generateKey: () => string = () => crypto.randomUUID(),
): IdempotencyKeyTracker {
  let last: { body: string; key: string } | null = null;
  return {
    keyFor(body) {
      const serialized = JSON.stringify(body);
      if (last?.body !== serialized) last = { body: serialized, key: generateKey() };
      return last.key;
    },
  };
}
