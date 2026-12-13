import { NotFoundError } from "../../../../core/errors";
import { findOrganizationLocales } from "../../../public";

/** The church's default language, the one the bank is written in. */
export async function findDefaultLocale(
  organizationId: string,
): Promise<string> {
  const organization = await findOrganizationLocales(organizationId);
  if (!organization) throw new NotFoundError("The church was not found");
  return organization.defaultLocale;
}
