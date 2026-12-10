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
