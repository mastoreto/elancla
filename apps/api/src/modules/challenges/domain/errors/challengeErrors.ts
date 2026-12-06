import { DomainError } from "../../../../core/errors";

/** Another edition of the church already uses that year. */
export class EditionYearTakenError extends DomainError {
  readonly status = 409;
  readonly code = "edition_year_taken";

  constructor(year: number) {
    super(`There is already an edition for ${year}`);
  }
}

/** Deleting the edition would orphan its devotionals: they go first. */
export class EditionInUseError extends DomainError {
  readonly status = 409;
  readonly code = "edition_in_use";

  constructor() {
    super("The edition still has devotionals; delete them first");
  }
}

/** Another request activated an edition at the same time. */
export class ActiveEditionConflictError extends DomainError {
  readonly status = 409;
  readonly code = "active_edition_conflict";

  constructor() {
    super(
      "Another edition was activated at the same time; reload and try again",
    );
  }
}

/** A devotional that is (or was) live is known to the public site: it is paused, not deleted. */
export class DevotionalLiveError extends DomainError {
  readonly status = 409;
  readonly code = "devotional_live";

  constructor() {
    super("The devotional has a live revision; pause it instead");
  }
}
