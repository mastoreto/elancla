import {
  type ChallengeQuestionLevel,
  QUESTION_BANK_RECOMMENDED_APPROVED_PER_LEVEL,
  QUESTION_REPETITION_MAX_RATE,
  type QuestionRepetitionLevelDto,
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

const PERCENT = 100;

/**
 * What the repetition pill says: the share of a quiz two people of the level share, measured on
 * the quizzes really served. Without two attempts there is nothing to compare yet.
 */
export function repetitionLabel(repetition: QuestionRepetitionLevelDto | undefined): string {
  if (!repetition || repetition.rate === null) return "Repetición: sin datos todavía";
  const attempts = repetition.attempts === 1 ? "1 intento" : `${repetition.attempts} intentos`;
  return `Repetición: ${Math.round(repetition.rate * PERCENT)} % · ${attempts}`;
}

/** The warning text when the repetition passes the target, so the pastoral generates more. */
export const REPETITION_WARNING = `La repetición real pasa del ${Math.round(QUESTION_REPETITION_MAX_RATE * PERCENT)} %: dos personas de este nivel comparten demasiado de su cuestionario. Genera más preguntas de este nivel con «Generar con IA» y apruébalas.`;
