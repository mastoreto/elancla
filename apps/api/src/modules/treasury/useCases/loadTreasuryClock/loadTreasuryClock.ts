import type { db, Prisma } from "@ancla/db";
import { findSettingsRow } from "../../data";
import { todayInTimeZone } from "../../domain";
import { toTreasurySettingsDto } from "../../mappers";
import { requireOrganization } from "../requireOrganization";

/** What the dates and the vote count of a request depend on: the settings and the organization's day. */
export interface TreasuryClock {
  /** The calendar day it is now for the church, `YYYY-MM-DD`. */
  today: string;
  /** Registration year: the year of the correlative code. */
  year: number;
  /** The first day of the books, `YYYY-MM-DD` (D-69). */
  startDate: string;
  approvalQuorum: number;
  /** Years nothing can be erased for (D-69). */
  retentionYears: number;
}

const YEAR_LENGTH = 4;

export async function loadTreasuryClock(
  client: Prisma.TransactionClient | typeof db,
  organizationId: string,
): Promise<TreasuryClock> {
  const organization = await requireOrganization(client, organizationId);
  const settings = toTreasurySettingsDto(
    await findSettingsRow(client, organizationId),
  );
  const today = todayInTimeZone(organization.timezone);
  return {
    today,
    year: Number(today.slice(0, YEAR_LENGTH)),
    startDate: settings.startDate,
    approvalQuorum: settings.approvalQuorum,
    retentionYears: settings.retentionYears,
  };
}
