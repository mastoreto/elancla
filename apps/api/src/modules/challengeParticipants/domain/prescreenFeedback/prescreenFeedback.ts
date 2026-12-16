const MESSAGES = {
  es: {
    too_short:
      "Tu respuesta es muy corta para corregirla. Escribe una o dos frases con tus palabras y vuelve a intentarlo mañana.",
    noise:
      "No pudimos entender tu respuesta. Escribe una o dos frases con tus palabras la próxima vez.",
  },
  en: {
    too_short:
      "Your answer is too short to grade. Write one or two sentences in your own words next time.",
    noise:
      "We could not make sense of your answer. Write one or two sentences in your own words next time.",
  },
  pt: {
    too_short:
      "Sua resposta é curta demais para ser corrigida. Escreva uma ou duas frases com suas palavras da próxima vez.",
    noise:
      "Não conseguimos entender sua resposta. Escreva uma ou duas frases com suas palavras da próxima vez.",
  },
} as const;

/** The kind note for an answer that was worth 0 without asking the model (never a dry "wrong"). */
export function prescreenFeedback(
  locale: string,
  reason: "too_short" | "noise",
): string {
  const messages = MESSAGES[locale as keyof typeof MESSAGES] ?? MESSAGES.es;
  return messages[reason];
}
