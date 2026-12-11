import { DomainError } from "../../../../../core/errors";

/** The author is not a person of the organization with the devotional-author role. */
export class InvalidDevotionalAuthorError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_author";

  constructor() {
    super(
      "The author must be a person profile with the devotional-author role",
    );
  }
}

/** Another live devotional of the same edition already takes that day. */
export class DevotionalDayTakenError extends DomainError {
  readonly status = 409;
  readonly code = "day_taken";

  constructor(day: number) {
    super(`Day ${day} already has a published devotional in this edition`);
  }
}

/** A stand-alone quiz without questions in the church's default language (400). */
export class DevotionalQuizRequiredError extends DomainError {
  readonly status = 400;
  readonly code = "quiz_required";

  constructor(locale: string) {
    super(`A quiz needs its questions in the default language (${locale})`);
  }
}

/** The article a quiz is linked to is missing, is not an article or belongs to another edition. */
export class InvalidLinkedDevotionalError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_linked_devotional";

  constructor() {
    super("A quiz can only be linked to an article of the same edition");
  }
}
