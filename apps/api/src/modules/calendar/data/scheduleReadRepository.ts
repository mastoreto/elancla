import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";
import { formatDateOnly, parseDateOnly, yearOf } from "../domain";

export function findOrganizationTimezone(
  organizationId: string,
): Promise<{ timezone: string } | null> {
  return db.organization.findUnique({
    where: { id: organizationId },
    select: { timezone: true },
  });
}

/**
 * What the resolution of a date range needs: the live sets, the exceptions inside the range and
 * the calendar years published among the years the range touches.
 */
export async function findScheduleContext(
  organizationId: string,
  range: { from: string; to: string },
) {
  const tenantDb = forOrganization(db, organizationId);
  const years = [...new Set([yearOf(range.from), yearOf(range.to)])];
  const [sets, exceptions, publishedYears] = await Promise.all([
    tenantDb.scheduleSet.findMany({
      where: { deletedAt: null },
      orderBy: [{ order: "asc" }, { id: "asc" }],
    }),
    tenantDb.scheduleException.findMany({
      where: {
        date: { gte: parseDateOnly(range.from), lte: parseDateOnly(range.to) },
      },
    }),
    tenantDb.calendarYear.findMany({
      where: { status: "PUBLISHED", year: { in: years } },
      select: { year: true },
    }),
  ]);
  return {
    sets,
    exceptions,
    publishedYears: publishedYears.map(({ year }) => year),
  };
}

export type ScheduleContextRows = Awaited<
  ReturnType<typeof findScheduleContext>
>;

interface PublicActivityFilter {
  scheduleSetIds: readonly string[];
  /** Only the activities that are a service time (worship or Bible school). */
  serviceOnly?: boolean;
  /** Only the activities linked to this ministry. */
  ministryId?: string;
  /** Only the activities marked "show on home". */
  homeOnly?: boolean;
}

const dateOrNull = (value: Date | null): string | null =>
  value === null ? null : formatDateOnly(value);

/**
 * The public, live activities of some sets: the candidates for a week of public hours. The
 * validity window comes as "YYYY-MM-DD" text, like the dates of the schedule resolution.
 */
export async function findPublicActivities(
  organizationId: string,
  filter: PublicActivityFilter,
) {
  const where: Prisma.RecurringActivityWhereInput = {
    deletedAt: null,
    isPublic: true,
    scheduleSetId: { in: [...filter.scheduleSetIds] },
    ...(filter.serviceOnly ? { serviceKind: { not: null } } : {}),
    ...(filter.homeOnly ? { showOnHome: true } : {}),
    ...(filter.ministryId
      ? { ministries: { some: { ministryId: filter.ministryId } } }
      : {}),
  };
  const rows = await forOrganization(
    db,
    organizationId,
  ).recurringActivity.findMany({
    where,
    include: {
      translations: true,
      ministries: { select: { ministryId: true } },
    },
    orderBy: [{ weekday: "asc" }, { start: "asc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    ...row,
    activeFrom: dateOrNull(row.activeFrom),
    activeTo: dateOrNull(row.activeTo),
  }));
}

export type PublicActivityRow = Awaited<
  ReturnType<typeof findPublicActivities>
>[number];

/** The public events of a year (internal ones never leave the CRM); their content is in the snapshots. */
export function findPublicEventRows(organizationId: string, year: number) {
  return forOrganization(db, organizationId).event.findMany({
    where: { year, visibility: "PUBLIC" },
    select: { id: true, sequence: true, liveAt: true },
  });
}

export type PublicEventRow = Awaited<
  ReturnType<typeof findPublicEventRows>
>[number];

/** Whether the calendar year exists and is published. */
export async function isYearPublished(
  organizationId: string,
  year: number,
): Promise<boolean> {
  const count = await forOrganization(db, organizationId).calendarYear.count({
    where: { year, status: "PUBLISHED" },
  });
  return count > 0;
}

/** The exceptions of a calendar year, with their messages in every language. */
export function findYearExceptions(organizationId: string, year: number) {
  return forOrganization(db, organizationId).scheduleException.findMany({
    where: {
      date: {
        gte: parseDateOnly(`${year}-01-01`),
        lte: parseDateOnly(`${year}-12-31`),
      },
    },
    include: { translations: true },
    orderBy: { date: "asc" },
  });
}

export type PublicExceptionRow = Awaited<
  ReturnType<typeof findYearExceptions>
>[number];
