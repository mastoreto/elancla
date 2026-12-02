import { DomainError } from "../../../../../core/errors";

/** An episode points at a show that is missing, deleted or of another organization. */
export class InvalidPodcastReferenceError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_show";

  constructor() {
    super("The episode must belong to a show of the organization");
  }
}
