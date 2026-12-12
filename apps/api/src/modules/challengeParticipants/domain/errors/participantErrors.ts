import { DomainError } from "../../../../core/errors";

/** The code is wrong, used, expired or out of attempts: always the same answer. */
export class InvalidEmailCodeError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_code";

  constructor() {
    super("The code is not valid; ask for a new one");
  }
}

/** The day is not published in the active edition. */
export class DayNotAvailableError extends DomainError {
  readonly status = 404;
  readonly code = "day_not_available";

  constructor() {
    super("That day is not available in the active edition");
  }
}

/** Web Push is not configured on this server. */
export class PushUnavailableError extends DomainError {
  readonly status = 503;
  readonly code = "push_unavailable";

  constructor() {
    super("Reminders are not available right now");
  }
}

/** The Google ID token is malformed, expired, for another app, or its email is not verified. */
export class GoogleTokenInvalidError extends DomainError {
  readonly status = 401;
  readonly code = "google_token_invalid";

  constructor() {
    super("The Google sign-in is not valid; try again");
  }
}

/** Google sign-in is not configured on this server (no OAuth client IDs). */
export class GoogleUnavailableError extends DomainError {
  readonly status = 503;
  readonly code = "google_unavailable";

  constructor() {
    super("Google sign-in is not available right now");
  }
}

/** The day has no quiz for this participant's language (nor the church's). */
export class QuizNotAvailableError extends DomainError {
  readonly status = 404;
  readonly code = "quiz_not_available";

  constructor() {
    super("That day has no quiz");
  }
}

/** The attempt does not exist or is not this participant's. */
export class QuizAttemptNotFoundError extends DomainError {
  readonly status = 404;
  readonly code = "attempt_not_found";

  constructor() {
    super("That quiz attempt was not found");
  }
}

/** The quiz was already sent or its time ran out: nothing more can be recorded in it. */
export class QuizAttemptClosedError extends DomainError {
  readonly status = 409;
  readonly code = "attempt_closed";

  constructor() {
    super("That quiz is already closed");
  }
}
