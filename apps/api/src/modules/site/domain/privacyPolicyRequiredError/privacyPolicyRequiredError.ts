import { DomainError } from "../../../../core/errors";

/** The newsletter collects personal data (Ley 18.331): the privacy policy has to be live first. */
export class PrivacyPolicyRequiredError extends DomainError {
  readonly status = 409;
  readonly code = "privacy_policy_required";

  constructor() {
    super("Publish the privacy policy page before enabling the newsletter");
  }
}
