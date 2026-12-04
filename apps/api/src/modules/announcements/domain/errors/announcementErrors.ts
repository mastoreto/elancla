import { DomainError } from "../../../../core/errors";

/** The announcement has a live revision (published or paused): the public site already knows it. */
export class AnnouncementLiveError extends DomainError {
  readonly status = 409;
  readonly code = "announcement_live";

  constructor() {
    super("The announcement is published; pause it before deleting it");
  }
}
