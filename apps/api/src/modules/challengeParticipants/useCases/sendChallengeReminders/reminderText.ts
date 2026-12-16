interface NoticePayload {
  title: string;
  body: string;
  /** Where the notification opens, relative to the challenge site. */
  url: string;
}

type Text = Omit<NoticePayload, "url">;

/** One body per reminder position, so the three of a day never read the same. */
const REMINDER_TEXT: Record<string, ((day: number) => Text)[]> = {
  es: [
    (day) => ({
      title: "Tu lectura de hoy",
      body: `El día ${day} del Desafío te espera.`,
    }),
    (day) => ({
      title: "Un momento con Dios",
      body: `Todavía puedes leer el día ${day}.`,
    }),
    (day) => ({
      title: "No lo dejes para mañana",
      body: `El día ${day} del Desafío sigue esperándote.`,
    }),
  ],
  en: [
    (day) => ({
      title: "Today's reading",
      body: `Day ${day} of the Challenge is waiting.`,
    }),
    (day) => ({
      title: "A moment with God",
      body: `You can still read day ${day}.`,
    }),
    (day) => ({
      title: "Don't leave it for tomorrow",
      body: `Day ${day} of the Challenge is still waiting for you.`,
    }),
  ],
  pt: [
    (day) => ({
      title: "Sua leitura de hoje",
      body: `O dia ${day} do Desafio está esperando.`,
    }),
    (day) => ({
      title: "Um momento com Deus",
      body: `Você ainda pode ler o dia ${day}.`,
    }),
    (day) => ({
      title: "Não deixe para amanhã",
      body: `O dia ${day} do Desafio continua esperando por você.`,
    }),
  ],
};

const RELEASE_TEXT: Record<string, (day: number) => Text> = {
  es: (day) => ({
    title: "Ya salió el devocional de hoy",
    body: `El día ${day} del Desafío ya está disponible.`,
  }),
  en: (day) => ({
    title: "Today's devotional is out",
    body: `Day ${day} of the Challenge is now available.`,
  }),
  pt: (day) => ({
    title: "O devocional de hoje já saiu",
    body: `O dia ${day} do Desafio já está disponível.`,
  }),
};

function withChurch(text: Text, churchName: string): NoticePayload {
  return {
    ...text,
    title: churchName ? `${text.title} · ${churchName}` : text.title,
    url: "/",
  };
}

/** The reminder in the participant's language (Spanish when it is another one). */
export function reminderText(
  input: { locale: string; day: number; position: number },
  churchName: string,
): NoticePayload {
  const variants = REMINDER_TEXT[input.locale] ?? REMINDER_TEXT.es ?? [];
  const variant = variants[input.position % variants.length];
  return withChurch(
    variant ? variant(input.day) : { title: "", body: "" },
    churchName,
  );
}

/** "Today's devotional is out", separate from the reminders. */
export function releaseNoticeText(
  input: { locale: string; day: number },
  churchName: string,
): NoticePayload {
  const text = RELEASE_TEXT[input.locale] ?? RELEASE_TEXT.es;
  return withChurch(
    text ? text(input.day) : { title: "", body: "" },
    churchName,
  );
}
