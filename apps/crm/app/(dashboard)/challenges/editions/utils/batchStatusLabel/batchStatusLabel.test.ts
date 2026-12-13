import { describe, expect, test } from "bun:test";
import type { QuestionBatchDto } from "@ancla/contracts";
import { batchStatusLabel } from "./batchStatusLabel";

const batch = (overrides: Partial<QuestionBatchDto>): QuestionBatchDto => ({
  id: crypto.randomUUID(),
  model: "gpt-6-luna",
  status: "SUBMITTED",
  requests: 93,
  collected: 0,
  failed: 0,
  error: null,
  createdAt: new Date().toISOString(),
  ...overrides,
});

describe("batchStatusLabel", () => {
  test("a batch in progress says the wait and what came back", () => {
    expect(batchStatusLabel(batch({}))).toBe(
      "En proceso (hasta 24 horas): 0 de 93 pedidos recibidos",
    );
  });

  test("a finished batch mentions its failed requests", () => {
    expect(batchStatusLabel(batch({ status: "COMPLETED", collected: 90, failed: 3 }))).toBe(
      "Terminado: 90 de 93 pedidos recibidos, 3 con error",
    );
  });

  test("a failed batch says why", () => {
    expect(batchStatusLabel(batch({ status: "FAILED", error: "expired" }))).toBe("Falló: expired");
  });
});
