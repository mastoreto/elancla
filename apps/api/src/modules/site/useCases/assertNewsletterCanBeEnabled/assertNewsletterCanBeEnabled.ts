import {
  PRIVACY_PAGE_SLUG,
  type SimplePageSnapshot,
  type SiteSectionStatus,
} from "@ancla/contracts";
import { listLiveSnapshots } from "../../../editorial";
import { PrivacyPolicyRequiredError } from "../../domain";

const hasPrivacySlug = (snapshot: Record<string, unknown>): boolean =>
  Object.values((snapshot as unknown as SimplePageSnapshot).translations).some(
    (translation) => translation.slug === PRIVACY_PAGE_SLUG,
  );

/**
 * Turning the newsletter on (it was not active and now is) needs the privacy policy page live; a
 * save that leaves it as it was never asks, so an unrelated change cannot be blocked by it.
 */
export async function assertNewsletterCanBeEnabled(input: {
  organizationId: string;
  before: SiteSectionStatus;
  after: SiteSectionStatus;
}): Promise<void> {
  const { organizationId, before, after } = input;
  if (after !== "active" || before === "active") return;
  const pages = await listLiveSnapshots(organizationId, "SIMPLE_PAGE");
  if (!pages.some(({ snapshot }) => hasPrivacySlug(snapshot))) {
    throw new PrivacyPolicyRequiredError();
  }
}
