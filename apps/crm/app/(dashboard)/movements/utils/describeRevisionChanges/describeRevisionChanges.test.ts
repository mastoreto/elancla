import { describe, expect, test } from "bun:test";
import type { MovementDetailDto, MovementSnapshotDto } from "@ancla/contracts";
import { describeRevisionChanges, describeRevisions } from "./describeRevisionChanges";

const names = {
  category: (id: string) => `rubro ${id}`,
  fund: (id: string) => `fondo ${id}`,
};

const snapshot = (overrides: Partial<MovementSnapshotDto>): MovementSnapshotDto => ({
  concept: "Luz",
  description: null,
  counterpartyName: "UTE",
  counterpartyTaxId: null,
  categoryId: "c1",
  fundId: "f1",
  documentType: null,
  documentNumber: null,
  documentStatus: "pending",
  documentNote: null,
  billedToOrganization: false,
  signedByName: null,
  ...overrides,
});

describe("describeRevisionChanges", () => {
  test("lists only the fields that differ, readable", () => {
    const changes = describeRevisionChanges(
      snapshot({}),
      snapshot({ concept: "Luz de noviembre", categoryId: "c2", documentType: "invoice" }),
      names,
    );
    expect(changes).toEqual([
      { label: "Concepto", before: "Luz", after: "Luz de noviembre" },
      { label: "Rubro", before: "rubro c1", after: "rubro c2" },
      { label: "Comprobante", before: "—", after: "Factura" },
    ]);
  });

  test("equal states have no changes", () => {
    expect(describeRevisionChanges(snapshot({}), snapshot({}), names)).toEqual([]);
  });
});

describe("describeRevisions", () => {
  test("compares each saved state with the one that followed, newest first", () => {
    const detail = {
      ...snapshot({ concept: "Luz de noviembre", documentNumber: "A-1" }),
      revisions: [
        { id: "r1", version: 1, reason: "a", snapshot: snapshot({}) },
        { id: "r2", version: 2, reason: "b", snapshot: snapshot({ concept: "Luz de noviembre" }) },
      ],
    } as unknown as MovementDetailDto;
    const result = describeRevisions(detail, names);
    expect(result.map((item) => item.revision.id)).toEqual(["r2", "r1"]);
    expect(result[0]?.changes).toEqual([
      { label: "Número del comprobante", before: "—", after: "A-1" },
    ]);
    expect(result[1]?.changes).toEqual([
      { label: "Concepto", before: "Luz", after: "Luz de noviembre" },
    ]);
  });
});
