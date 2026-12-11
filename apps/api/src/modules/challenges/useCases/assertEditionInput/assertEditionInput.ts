import type { CreateChallengeEditionBody } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import { NotFoundError, ValidationError } from "../../../../core/errors";
import { assertMediaValid } from "../../../editorial";
import { findOrganizationSermonConfig } from "../../../sermons";
import { findEditionByYear } from "../../data";
import { EditionYearTakenError } from "../../domain";

/**
 * What every write of an edition must satisfy, in its transaction: the languages include the
 * organization's default one and only enabled ones (400), the cover is a finished content image of
 * the organization (400 `invalid_media`) and no other edition uses the year (409).
 */
export async function assertEditionInput(
  tx: Prisma.TransactionClient,
  organizationId: string,
  body: CreateChallengeEditionBody,
  exceptId?: string,
): Promise<void> {
  const config = await findOrganizationSermonConfig(tx, organizationId);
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
  await assertMediaValid(
    { tx, organizationId },
    body.coverMediaId ? [body.coverMediaId] : [],
    "The cover must be a finished content image of the organization",
  );
  await assertMediaValid(
    { tx, organizationId },
    body.badgeMediaId ? [body.badgeMediaId] : [],
    "The badge must be a finished content image of the organization",
  );
  const sameYear = await findEditionByYear(tx, organizationId, body.year);
  if (sameYear && sameYear.id !== exceptId) {
    throw new EditionYearTakenError(body.year);
  }
}
