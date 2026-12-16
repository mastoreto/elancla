"use client";

import { useState } from "react";
import {
  createIdempotencyKeyTracker,
  type IdempotencyKeyTracker,
} from "@/lib/idempotency/createIdempotencyKeyTracker";

/** One key tracker for the life of a form: its retries repeat the key, its edits renew it. */
export function useIdempotencyKeys(): IdempotencyKeyTracker {
  const [tracker] = useState(() => createIdempotencyKeyTracker());
  return tracker;
}
