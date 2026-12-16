import { describe, expect, test } from "bun:test";
import type { QuestionRequest } from "../questionRequest";
import { buildQuestionPrompt } from "./buildQuestionPrompt";

const request: QuestionRequest = {
  customId: "x:L2",
  devotionalId: "01a26c8a-ca73-756c-a0b6-6f25fd1268ee",
  locale: "es",
  level: 2,
  count: 25,
  passageReference: "Efesios 1:3-14",
  passageText: "1:3 Bendito el Dios y Padre",
  passageVersion: "Reina-Valera 1909",
  devotionalTitle: "Bendecidos",
  devotionalText: "Dios nos bendijo en Cristo.",
  existingPrompts: [],
  guide: "",
};

describe("buildQuestionPrompt", () => {
  test("puts both texts and the amount in the input", () => {
    const { input } = buildQuestionPrompt(request);
    expect(input).toContain("Efesios 1:3-14");
    expect(input).toContain("1:3 Bendito el Dios y Padre");
    expect(input).toContain("Dios nos bendijo en Cristo.");
    expect(input).toContain("Escribe 25 preguntas de nivel 2.");
  });

  test("adds the church's guide after the fixed rules, and nothing when it is blank", () => {
    const guide =
      "Preguntá por personajes y lugares; evitá preguntas de fechas.";
    const withGuide = buildQuestionPrompt({ ...request, guide }).instructions;
    expect(withGuide).toContain("Guía de la iglesia");
    expect(withGuide.indexOf(guide)).toBeGreaterThan(
      withGuide.indexOf("Reglas:"),
    );
    expect(
      buildQuestionPrompt({ ...request, guide: "  " }).instructions,
    ).not.toContain("Guía de la iglesia");
  });

  test("states the rules of plan 1.14 in the instructions", () => {
    const { instructions } = buildQuestionPrompt(request);
    expect(instructions).toContain("SOLO lo que dicen esos dos textos");
    expect(instructions).toContain("UNA sola correcta");
    expect(instructions).toContain("«todas las anteriores»");
    expect(instructions).toContain("cita el versículo");
    expect(instructions).toContain("español de Uruguay");
    expect(instructions).toContain("Nivel 2, comprensión");
  });

  test("each level asks for its own kind of question", () => {
    const rule = (level: 1 | 2 | 3) =>
      buildQuestionPrompt({ ...request, level }).instructions;
    expect(rule(1)).toContain("Nivel 1, literal");
    expect(rule(3)).toContain("Nivel 3, aplicación e inferencia");
  });

  test("lists the questions to avoid only when there are some", () => {
    expect(buildQuestionPrompt(request).input).not.toContain("ya existen");
    const { input } = buildQuestionPrompt({
      ...request,
      existingPrompts: ["¿Quién escribe?"],
    });
    expect(input).toContain("ya existen");
    expect(input).toContain("- ¿Quién escribe?");
  });
});
