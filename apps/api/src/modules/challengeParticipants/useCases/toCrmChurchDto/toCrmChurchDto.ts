import type { CrmChurchDto } from "@ancla/contracts";
import type { ChurchRow } from "../../data";
import { readFairPlayMessages } from "../../domain";

export function toCrmChurchDto(row: ChurchRow, members: number): CrmChurchDto {
  return {
    id: row.id,
    name: row.name,
    country: row.country,
    city: row.city,
    address: row.address,
    code: row.code,
    isHost: row.isHost,
    status: row.status === "ACTIVE" ? "active" : "hidden",
    members,
    fairPlay: {
      enabled: row.fairPlayEnabled,
      messages: readFairPlayMessages(row.fairPlayMessages),
    },
    createdAt: row.createdAt.toISOString(),
  };
}
