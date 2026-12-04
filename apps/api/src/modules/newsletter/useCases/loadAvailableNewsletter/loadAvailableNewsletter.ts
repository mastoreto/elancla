import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { resolveSectionStatuses } from "../../../site";
import {
  findNewsletterConfig,
  type NewsletterOrganizationConfig,
} from "../../data";
import {
  NewsletterUnavailableError,
  PublicSiteUrlRequiredError,
} from "../../domain";

/** The organization's newsletter settings once it is known they have a web address to link to. */
export interface NewsletterConfig
  extends Omit<NewsletterOrganizationConfig, "publicSiteUrl"> {
  publicSiteUrl: string;
}

/**
 * For the public form: the section must be active and the church must have a public address (a
 * confirmation email without a working link is useless). Both are the same 409 for the visitor.
 */
export async function loadAvailableNewsletter(
  organizationId: string,
): Promise<NewsletterConfig> {
  const config = await findNewsletterConfig(db, organizationId);
  if (!config) throw new NotFoundError("The church was not found");
  const { newsletter } = resolveSectionStatuses(config.sectionStatuses);
  if (newsletter !== "active" || config.publicSiteUrl === null) {
    throw new NewsletterUnavailableError();
  }
  return { ...config, publicSiteUrl: config.publicSiteUrl };
}

/** For the CRM: the section may be off (an editor can still prepare an issue) but links need an address. */
export async function loadNewsletterConfig(
  organizationId: string,
): Promise<NewsletterConfig> {
  const config = await findNewsletterConfig(db, organizationId);
  if (!config) throw new NotFoundError("The church was not found");
  if (config.publicSiteUrl === null) throw new PublicSiteUrlRequiredError();
  return { ...config, publicSiteUrl: config.publicSiteUrl };
}
