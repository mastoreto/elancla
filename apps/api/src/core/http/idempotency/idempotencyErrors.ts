import { DomainError } from "../../errors";

/** The key was already used for a request with other content: a client bug, never replayed. */
export class IdempotencyKeyReusedError extends DomainError {
  readonly status = 422;
  readonly code = "idempotency_key_reused";

  constructor() {
    super("That Idempotency-Key was used for a different request");
  }
}

/** The first request with this key has not finished: the retry must wait, not run in parallel. */
export class IdempotencyInProgressError extends DomainError {
  readonly status = 409;
  readonly code = "idempotency_in_progress";

  constructor() {
    super("A request with that Idempotency-Key is still being processed");
  }
}
