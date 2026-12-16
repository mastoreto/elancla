import type { FundDto, TreasuryFundKindValue } from "@ancla/contracts";
import type { FundKind } from "@ancla/db";
import type { FundRow } from "../../data";

const KIND_TO_WIRE: Record<FundKind, TreasuryFundKindValue> = {
  GENERAL: "general",
  MINISTRY: "ministry",
  PROJECT: "project",
};

export function toFundDto(row: FundRow): FundDto {
  return {
    id: row.id,
    kind: KIND_TO_WIRE[row.kind],
    name: row.name,
    ministryId: row.ministryId,
    projectId: row.projectId,
    version: row.version,
    archivedAt: row.archivedAt?.toISOString() ?? null,
  };
}
