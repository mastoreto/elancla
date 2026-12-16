import {
  OPEN_QUESTION_PROMPT_MAX_LENGTH,
  OPEN_QUESTION_REFERENCE_MAX_LENGTH,
} from "@ancla/contracts";

export interface OpenProposalRequest {
  locale: string;
  count: number;
  passageReference: string;
  /** The passage in the RV1909, one verse per line. */
  passageText: string;
  devotionalTitle: string;
  devotionalText: string;
  /** Prompts the day already has: the model must not repeat them. */
  existingPrompts: readonly string[];
  /** The church's own guide for its questions; empty for the fixed rules alone. */
  guide: string;
}

const LANGUAGE_RULE: Record<string, string> = {
  es: "Escribe todo en español de Uruguay: tuteo o voseo cálido y natural.",
};

/** The messages that ask a model to propose open questions, each with its reference answer. */
export function buildOpenProposalPrompt(request: OpenProposalRequest): {
  instructions: string;
  input: string;
} {
  const language =
    LANGUAGE_RULE[request.locale] ??
    `Escribe todo en el idioma "${request.locale}", el mismo de los textos.`;
  const guide = request.guide.trim();
  const instructions = [
    "Eres un redactor de preguntas de reflexión para el Desafío de verano de una iglesia.",
    "Escribes preguntas abiertas (de respuesta escrita) sobre el pasaje bíblico y el devocional del día que te paso, cada una con su respuesta de referencia.",
    "",
    "Reglas:",
    "- Usa SOLO lo que dicen esos dos textos. No uses otros conocimientos ni otros pasajes.",
    "- La pregunta pide pensar y aplicar (qué dice el texto y qué significa para la vida), y se puede responder en una o dos frases.",
    "- La respuesta de referencia es lo que respondería un pastor: la idea central en dos o tres frases, apoyada en el versículo, citado con capítulo:versículo. Solo versículos del pasaje.",
    `- Largo máximo: pregunta ${OPEN_QUESTION_PROMPT_MAX_LENGTH} caracteres, respuesta de referencia ${OPEN_QUESTION_REFERENCE_MAX_LENGTH}.`,
    "- Las preguntas no se repiten ni preguntan lo mismo con otras palabras.",
    `- ${language}`,
    ...(guide === ""
      ? []
      : [
          "",
          "Guía de la iglesia para sus preguntas. Síguela en todo lo que no contradiga las reglas de arriba:",
          guide,
        ]),
  ].join("\n");
  const avoid =
    request.existingPrompts.length > 0
      ? [
          "",
          "Preguntas que ya existen (no las repitas):",
          ...request.existingPrompts.map((prompt) => `- ${prompt}`),
        ]
      : [];
  const input = [
    `Pasaje: ${request.passageReference} (Reina-Valera 1909)`,
    request.passageText,
    "",
    `Devocional: ${request.devotionalTitle}`,
    request.devotionalText,
    ...avoid,
    "",
    `Escribe ${request.count} ${request.count === 1 ? "pregunta abierta" : "preguntas abiertas"}.`,
  ].join("\n");
  return { instructions, input };
}
