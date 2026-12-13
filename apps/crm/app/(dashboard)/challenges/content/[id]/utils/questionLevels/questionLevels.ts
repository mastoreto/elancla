import {
  type ChallengeQuestionLevel,
  QUESTION_BANK_RECOMMENDED_APPROVED_PER_LEVEL,
} from "@ancla/contracts";

export const LEVEL_NAMES: Record<ChallengeQuestionLevel, string> = {
  1: "Nivel 1 · Literal",
  2: "Nivel 2 · Comprensión",
  3: "Nivel 3 · Aplicación e inferencia",
};

export const LEVEL_HINTS: Record<ChallengeQuestionLevel, string> = {
  1: "Un dato que el texto dice de forma explícita.",
  2: "El sentido de una idea o la relación entre dos ideas del texto.",
  3: "Qué se sigue del texto y cómo se aplica, sin salir de él.",
};

/** What the approved counter says of a level, e.g. "Aprobadas: 12 de 20". */
export function approvedCounterLabel(approved: number): string {
  return `Aprobadas: ${approved} de ${QUESTION_BANK_RECOMMENDED_APPROVED_PER_LEVEL}`;
}
