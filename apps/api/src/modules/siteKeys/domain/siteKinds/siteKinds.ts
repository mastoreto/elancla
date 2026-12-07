import type { SiteKind } from "@ancla/contracts";
import type { SiteKind as DbSiteKind } from "@ancla/db";

const TO_DB = {
  main: "MAIN",
  challenge: "CHALLENGE",
} as const satisfies Record<SiteKind, DbSiteKind>;

const FROM_DB = {
  MAIN: "main",
  CHALLENGE: "challenge",
} as const satisfies Record<DbSiteKind, SiteKind>;

export function toDbSiteKind(kind: SiteKind): DbSiteKind {
  return TO_DB[kind];
}

export function fromDbSiteKind(kind: DbSiteKind): SiteKind {
  return FROM_DB[kind];
}
