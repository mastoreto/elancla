export const NEWSLETTER_EMAIL_LOCALES = ["es", "en", "pt"] as const;
export type NewsletterEmailLocale = (typeof NEWSLETTER_EMAIL_LOCALES)[number];

const DEFAULT_NEWSLETTER_LOCALE: NewsletterEmailLocale = "es";

export interface NewsletterEmailCopy {
  /** The `lang` of the document. */
  htmlLang: string;
  confirm: {
    subject: (churchName: string) => string;
    heading: string;
    intro: (churchName: string) => string;
    button: string;
    expiry: (days: number) => string;
    ignore: string;
    reason: string;
    fallback: string;
  };
  issue: {
    greeting: (name: string) => string;
    greetingAnonymous: string;
    readMore: string;
    postsTitle: string;
    reason: (churchName: string) => string;
    unsubscribe: string;
    testPrefix: string;
  };
}

const COPY: Record<NewsletterEmailLocale, NewsletterEmailCopy> = {
  es: {
    htmlLang: "es",
    confirm: {
      subject: (churchName) => `Confirma tu suscripción a ${churchName}`,
      heading: "Confirma tu suscripción",
      intro: (churchName) =>
        `Pediste recibir las novedades de ${churchName} por correo. Para empezar, confirma que este es tu email.`,
      button: "Confirmar mi suscripción",
      expiry: (days) => `Este enlace vence en ${days} días.`,
      ignore:
        "Si no fuiste tú, puedes ignorar este correo: no te vamos a escribir.",
      reason: "Recibiste este correo porque alguien pidió suscribirse.",
      fallback: "¿El botón no funciona? Copia este enlace en tu navegador:",
    },
    issue: {
      greeting: (name) => `Hola, ${name}`,
      greetingAnonymous: "Hola",
      readMore: "Leer el artículo",
      postsTitle: "Para leer",
      reason: (churchName) =>
        `Recibes este correo porque te suscribiste a las novedades de ${churchName}.`,
      unsubscribe: "Darme de baja",
      testPrefix: "[Prueba]",
    },
  },
  en: {
    htmlLang: "en",
    confirm: {
      subject: (churchName) => `Confirm your subscription to ${churchName}`,
      heading: "Confirm your subscription",
      intro: (churchName) =>
        `You asked to get the news from ${churchName} by email. To start, confirm that this is your address.`,
      button: "Confirm my subscription",
      expiry: (days) => `This link expires in ${days} days.`,
      ignore:
        "If it was not you, just ignore this email: we will not write to you.",
      reason: "You got this email because someone asked to subscribe.",
      fallback: "The button does not work? Copy this link into your browser:",
    },
    issue: {
      greeting: (name) => `Hello, ${name}`,
      greetingAnonymous: "Hello",
      readMore: "Read the article",
      postsTitle: "To read",
      reason: (churchName) =>
        `You get this email because you subscribed to the news from ${churchName}.`,
      unsubscribe: "Unsubscribe",
      testPrefix: "[Test]",
    },
  },
  pt: {
    htmlLang: "pt",
    confirm: {
      subject: (churchName) => `Confirme sua inscrição em ${churchName}`,
      heading: "Confirme sua inscrição",
      intro: (churchName) =>
        `Você pediu para receber as novidades de ${churchName} por e-mail. Para começar, confirme que este é o seu endereço.`,
      button: "Confirmar minha inscrição",
      expiry: (days) => `Este link vence em ${days} dias.`,
      ignore:
        "Se não foi você, é só ignorar este e-mail: não vamos escrever para você.",
      reason: "Você recebeu este e-mail porque alguém pediu a inscrição.",
      fallback: "O botão não funciona? Copie este link no seu navegador:",
    },
    issue: {
      greeting: (name) => `Olá, ${name}`,
      greetingAnonymous: "Olá",
      readMore: "Ler o artigo",
      postsTitle: "Para ler",
      reason: (churchName) =>
        `Você recebe este e-mail porque se inscreveu nas novidades de ${churchName}.`,
      unsubscribe: "Cancelar a inscrição",
      testPrefix: "[Teste]",
    },
  },
};

function isNewsletterLocale(value: string): value is NewsletterEmailLocale {
  return (NEWSLETTER_EMAIL_LOCALES as readonly string[]).includes(value);
}

/** The copy of a language; one the emails do not speak (`es-UY`, `fr`) gets the base language or Spanish. */
export function newsletterCopyFor(locale: string): NewsletterEmailCopy {
  const base = locale.split("-")[0] ?? locale;
  return COPY[isNewsletterLocale(base) ? base : DEFAULT_NEWSLETTER_LOCALE];
}
