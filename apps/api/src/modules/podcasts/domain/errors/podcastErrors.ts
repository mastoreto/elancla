import { DomainError } from "../../../../core/errors";

/** Deleting would leave episodes pointing at a show that no longer exists. */
export class ShowInUseError extends DomainError {
  readonly status = 409;
  readonly code = "show_in_use";

  constructor() {
    super("Episodes belong to this show; delete them first");
  }
}

/** A host is not a person profile of the organization with the `podcast-host` role. */
export class InvalidHostError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_host";

  constructor() {
    super("Every host must be a person profile with the podcast host role");
  }
}

/** The episode has a live revision (published or paused): the public site already shows it. */
export class EpisodeLiveError extends DomainError {
  readonly status = 409;
  readonly code = "episode_live";

  constructor() {
    super("The episode is published; pause it before deleting it");
  }
}

/** A manual link is already used by another episode of the organization. */
export class EpisodeLinkTakenError extends DomainError {
  readonly status = 409;
  readonly code = "link_already_used";

  constructor() {
    super("That link already belongs to another episode");
  }
}
