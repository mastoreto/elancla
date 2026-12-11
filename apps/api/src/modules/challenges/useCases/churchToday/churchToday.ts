import type { db, Prisma } from "@ancla/db";
import { findOrganizationTimezone } from "../../data";
import { calendarDateIn } from "../../domain";

/** The church's current date (`YYYY-MM-DD`): editions end and start on its wall clock. */
export async function churchToday(
  client: Prisma.TransactionClient | typeof db,
  organizationId: string,
  now: Date = new Date(),
): Promise<string> {
  return calendarDateIn(
    await findOrganizationTimezone(client, organizationId),
    now,
  );
}
