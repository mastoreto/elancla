import { DomainError } from "../../../../core/errors";

/** The post is known to the public site (published or paused): it cannot be deleted. */
export class PostLiveError extends DomainError {
  readonly status = 409;
  readonly code = "post_live";

  constructor() {
    super("The post has been published; it cannot be deleted");
  }
}
