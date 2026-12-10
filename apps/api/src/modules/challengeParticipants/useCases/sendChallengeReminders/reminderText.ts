interface ReminderPayload {
  title: string;
  body: string;
  /** Where the notification opens, relative to the challenge site. */
  url: string;
}

const TEXT: Record<string, (day: number) => Omit<ReminderPayload, "url">> = {
  es: (day) => ({
    title: "Tu lectura de hoy",
    body: `El día ${day} del Desafío te espera.`,
  }),
  en: (day) => ({
    title: "Today's reading",
    body: `Day ${day} of the Challenge is waiting.`,
  }),
  pt: (day) => ({
    title: "Sua leitura de hoje",
    body: `O dia ${day} do Desafio está esperando.`,
  }),
};

/** The notification in the participant's language (Spanish when it is another one). */
export function reminderText(
  locale: string,
  day: number,
  churchName: string,
): ReminderPayload {
  const text = (TEXT[locale] ?? TEXT.es)(day);
  return {
    ...text,
    title: churchName ? `${text.title} · ${churchName}` : text.title,
    url: "/",
  };
}
