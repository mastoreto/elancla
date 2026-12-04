import type { UpsertNewsletterIssueBody } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import { NotFoundError, ValidationError } from "../../../../core/errors";
import { findExistingPostIds, findNewsletterConfig } from "../../data";
import { InvalidIssuePostError } from "../../domain";

/**
 * What every write of an issue must satisfy, in its transaction: the languages include the
 * organization's default one (what a subscriber without their own language gets) and only enabled
 * ones (400, one issue per fault), and every post is a post of the organization (400 `invalid_post`).
 * Whether a post is live is not asked here: it is asked when the issue is sent.
 */
export async function assertIssueInput(
  tx: Prisma.TransactionClient,
  organizationId: string,
  body: UpsertNewsletterIssueBody,
): Promise<void> {
  const config = await findNewsletterConfig(tx, organizationId);
  if (!config) throw new NotFoundError("The organization was not found");
  const issues = Object.keys(body.translations)
    .filter((locale) => !config.locales.includes(locale))
    .map((locale) => ({
      path: `translations.${locale}`,
      message: `${locale} is not an enabled language`,
    }));
  if (!body.translations[config.defaultLocale]) {
    issues.push({
      path: `translations.${config.defaultLocale}`,
      message: `The ${config.defaultLocale} translation (the default language) is required`,
    });
  }
  if (issues.length > 0) {
    throw new ValidationError("Some languages are not valid", issues);
  }
  const known = await findExistingPostIds(tx, organizationId, body.postIds);
  if (known.size !== body.postIds.length) throw new InvalidIssuePostError();
}
