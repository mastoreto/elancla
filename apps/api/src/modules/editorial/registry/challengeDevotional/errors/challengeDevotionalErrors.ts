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
