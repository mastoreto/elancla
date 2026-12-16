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

/** Church codes and the in-app administration are switched off (`CHALLENGE_CHURCHES_ENABLED`). */
export class ChurchesDisabledError extends DomainError {
  readonly status = 404;
  readonly code = "churches_disabled";

  constructor() {
    super("Churches are not available right now");
  }
}

/** No active church has that code. */
export class ChurchNotFoundError extends DomainError {
  readonly status = 404;
  readonly code = "church_not_found";

  constructor() {
    super("No church has that code");
  }
}

/** A church already exists at that address: the person should join it with its code. */
export class ChurchExistsError extends DomainError {
  readonly status = 409;
  readonly code = "church_exists";

  constructor(church: { name: string; city: string }) {
    super(
      `A church already exists at that address: ${church.name} (${church.city}). Join it with its code`,
    );
  }
}

/** Creating a church needs an account (a verified email), so its admin can be found again. */
export class AccountRequiredError extends DomainError {
  readonly status = 403;
  readonly code = "account_required";

  constructor() {
    super("Create your account first to register a church");
  }
}

/** The first week of the edition is over: changing church is only possible from the CRM. */
export class ChurchChangeClosedError extends DomainError {
  readonly status = 403;
  readonly code = "church_change_closed";

  constructor() {
    super("The period to change church is over");
  }
}

/** The caller does not administer what they asked for. */
export class NotAdminError extends DomainError {
  readonly status = 403;
  readonly code = "not_admin";

  constructor() {
    super("You do not administer that");
  }
}
