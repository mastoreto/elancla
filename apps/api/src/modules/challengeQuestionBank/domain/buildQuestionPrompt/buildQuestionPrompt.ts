import type { ChallengeQuestionLevel } from "@ancla/contracts";
import {
  DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH,
  QUESTION_BANK_OPTIONS_MAX,
  QUESTION_BANK_OPTIONS_MIN,
} from "@ancla/contracts";
import type { QuestionRequest } from "../questionRequest";

export interface QuestionPrompt {
  /** The rules, the same for every request of a level. */
  instructions: string;
  /** The texts of the day and what to write. */
  input: string;
}

/** What each level asks of the question; they stay inside the two texts. */
const LEVEL_RULES: Record<ChallengeQuestionLevel, string> = {
  1: "Nivel 1, literal: pregunta por un dato que el texto dice de forma explícita (quién, qué, cuándo, dónde, cuántos).",
  2: "Nivel 2, comprensión: pregunta por el sentido de una idea o por la relación entre dos ideas del texto (causa y efecto, contraste, propósito).",
  3: "Nivel 3, aplicación e inferencia: pregunta qué se sigue de lo que dicen los textos o cómo se aplica a la vida, siempre que la respuesta correcta se pueda sostener con lo que ellos dicen.",
};

const LANGUAGE_RULE: Record<string, string> = {
  es: "Escribe todo en español de Uruguay: tuteo o voseo cálido y natural, sin regionalismos de otros países.",
};

const SMALL_NUMBERS = {
  prompt: DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH,
  option: DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH,
  explanation: DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH,
};

/**
 * The church's guide, after the fixed rules: it shapes tone and kinds of questions, but cannot undo
 * a rule (the texts stay the only source, one correct option).
 */
function guideSection(guide: string): string[] {
  const trimmed = guide.trim();
  if (trimmed === "") return [];
  return [
    "",
    "Guía de la iglesia para sus preguntas. Síguela en todo lo que no contradiga las reglas de arriba:",
    trimmed,
  ];
}

/**
 * The messages that ask a model for the questions of one level of one day. The rules fix what plan
 * 1.14 demands: the two texts of the day are the only source, one correct option, believable
 * distractors, the verse cited in the explanation.
 */
export function buildQuestionPrompt(request: QuestionRequest): QuestionPrompt {
  const language =
    LANGUAGE_RULE[request.locale] ??
    `Escribe todo en el idioma "${request.locale}", el mismo de los textos.`;
  const instructions = [
    "Eres un redactor de cuestionarios bíblicos para el Desafío de verano de una iglesia.",
    "Escribes preguntas de opción múltiple sobre el pasaje bíblico y el devocional del día que te paso.",
    "",
    "Reglas:",
    "- Usa SOLO lo que dicen esos dos textos. No uses otros conocimientos, otros pasajes ni otras versiones de la Biblia.",
    `- Apunta al sentido del texto, no a una palabra exacta: la Biblia citada es la ${request.passageVersion} y difiere un poco de otras versiones.`,
    `- Cada pregunta tiene entre ${QUESTION_BANK_OPTIONS_MIN} y ${QUESTION_BANK_OPTIONS_MAX} opciones y UNA sola correcta, inequívoca: nadie con los textos delante puede dudar de cuál es.`,
    "- Los distractores son verosímiles y del mismo tipo que la respuesta correcta, sin ser correctos ni absurdos. Nunca uses «todas las anteriores» ni «ninguna de las anteriores».",
    "- Varía la posición de la opción correcta.",
    '- "correctIndex" es la posición (desde 0) de la opción correcta en "options".',
    `- La explicación dice por qué es correcta y cita el versículo del pasaje donde se apoya, con el formato capítulo:versículo (por ejemplo, 1:7). Cita solo versículos del pasaje.`,
    `- Largo máximo: pregunta ${SMALL_NUMBERS.prompt} caracteres, cada opción ${SMALL_NUMBERS.option}, explicación ${SMALL_NUMBERS.explanation}.`,
    "- Las preguntas de una misma respuesta no se repiten ni preguntan lo mismo con otras palabras.",
    `- ${LEVEL_RULES[request.level]}`,
    `- ${language}`,
    ...guideSection(request.guide),
  ].join("\n");

  const avoid =
    request.existingPrompts.length > 0
      ? [
          "",
          "Preguntas que ya existen (no las repitas ni preguntes lo mismo):",
          ...request.existingPrompts.map((prompt) => `- ${prompt}`),
        ]
      : [];
  const input = [
    `Pasaje: ${request.passageReference} (${request.passageVersion})`,
    request.passageText,
    "",
    `Devocional: ${request.devotionalTitle}`,
    request.devotionalText,
    ...avoid,
    "",
    `Escribe ${request.count} preguntas de nivel ${request.level}.`,
  ].join("\n");
  return { instructions, input };
}
