import { DomainError } from "../../../../core/errors";

/** The newsletter section is off (or the church has no public address to build links on). */
export class NewsletterUnavailableError extends DomainError {
  readonly status = 409;
  readonly code = "newsletter_unavailable";

  constructor() {
    super("The newsletter is not available right now");
  }
}

/** The token is wrong, altered, expired or of someone who is gone: the answer is the same. */
export class InvalidNewsletterTokenError extends DomainError {
  readonly status = 410;
  readonly code = "invalid_token";

  constructor() {
    super("The link is not valid or has expired");
  }
}

/** The church has no public address, so the links of the email cannot be built. */
export class PublicSiteUrlRequiredError extends DomainError {
  readonly status = 409;
  readonly code = "public_site_url_required";

  constructor() {
    super("Set the public address of the site before sending emails");
  }
}

/** Only drafts are edited, deleted or sent for the first time. */
export class IssueNotDraftError extends DomainError {
  readonly status = 409;
  readonly code = "issue_not_draft";

  constructor() {
    super("Only a draft can be changed");
  }
}

/** The issue already reached everyone: sending it again would be a duplicate. */
export class IssueAlreadySentError extends DomainError {
  readonly status = 409;
  readonly code = "issue_already_sent";

  constructor() {
    super("This issue was already sent");
  }
}

/** A highlighted post is no longer live, so the email would link to nothing. */
export class PostNotLiveError extends DomainError {
  readonly status = 422;
  readonly code = "post_not_live";

  constructor() {
    super("A highlighted post is no longer published");
  }
}

/** An id of the body is not a post of the organization. */
export class InvalidIssuePostError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_post";

  constructor() {
    super("Every highlighted post must be a post of this church");
  }
}
