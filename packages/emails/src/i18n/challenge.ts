export const CHALLENGE_EMAIL_LOCALES = ["es", "en", "pt"] as const;
export type ChallengeEmailLocale = (typeof CHALLENGE_EMAIL_LOCALES)[number];

const DEFAULT_CHALLENGE_LOCALE: ChallengeEmailLocale = "es";

export interface ChallengeEmailCopy {
  htmlLang: string;
  code: {
    subject: (code: string) => string;
    heading: (challengeName: string) => string;
    intro: string;
    expiry: (minutes: number) => string;
    ignore: string;
    reason: string;
    /** The alt text of the wordmark image. */
    wordmark: string;
  };
}

const COPY: Record<ChallengeEmailLocale, ChallengeEmailCopy> = {
  es: {
    htmlLang: "es",
    code: {
      subject: (code) => `${code} es tu código del Desafío`,
      heading: (challengeName) => `Tu código para ${challengeName}`,
      intro:
        "Escribí este código en la web o en la app para guardar tu avance:",
      expiry: (minutes) => `Vence en ${minutes} minutos y sirve una sola vez.`,
      ignore:
        "Si no lo pediste, ignorá este correo: nadie puede entrar sin el código.",
      reason: "Te escribimos porque alguien pidió un código para",
      wordmark: "desafío de verano",
    },
  },
  en: {
    htmlLang: "en",
    code: {
      subject: (code) => `${code} is your Challenge code`,
      heading: (challengeName) => `Your code for ${challengeName}`,
      intro:
        "Enter this code on the website or in the app to save your progress:",
      expiry: (minutes) =>
        `It expires in ${minutes} minutes and works only once.`,
      ignore:
        "If you did not ask for it, ignore this email: nobody can get in without the code.",
      reason: "We are writing because someone asked for a code for",
      wordmark: "summer challenge",
    },
  },
  pt: {
    htmlLang: "pt",
    code: {
      subject: (code) => `${code} é o seu código do Desafio`,
      heading: (challengeName) => `Seu código para ${challengeName}`,
      intro: "Digite este código no site ou no app para salvar seu progresso:",
      expiry: (minutes) =>
        `Ele vence em ${minutes} minutos e serve uma única vez.`,
      ignore:
        "Se você não pediu, ignore este e-mail: ninguém entra sem o código.",
      reason: "Escrevemos porque alguém pediu um código para",
      wordmark: "desafio de verão",
    },
  },
};

const isChallengeLocale = (locale: string): locale is ChallengeEmailLocale =>
  (CHALLENGE_EMAIL_LOCALES as readonly string[]).includes(locale);

export function challengeCopyFor(locale: string): ChallengeEmailCopy {
  return COPY[isChallengeLocale(locale) ? locale : DEFAULT_CHALLENGE_LOCALE];
}
