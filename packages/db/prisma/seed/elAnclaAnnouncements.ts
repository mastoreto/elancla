/** Dev data for the announcements (es/en/pt). The periods are relative to the day of the seed. */
export interface SeedAnnouncement {
  /** Days from the seed to the start of the period. */
  startsInDays: number;
  durationDays: number;
  priority: number;
  linkUrl?: string;
  translations: Record<
    "es" | "en" | "pt",
    { title: string; body: string; buttonLabel?: string }
  >;
}

export const SEED_ANNOUNCEMENTS: readonly SeedAnnouncement[] = [
  {
    startsInDays: 0,
    durationDays: 30,
    priority: 60,
    linkUrl: "/calendario-anual",
    translations: {
      es: {
        title: "Culto de Navidad",
        body: "Te invitamos a celebrar el nacimiento de Jesús con nosotros. Habrá música, una palabra para toda la familia y un tiempo de compartir.",
        buttonLabel: "Ver el calendario",
      },
      en: {
        title: "Christmas service",
        body: "Join us to celebrate the birth of Jesus. There will be music, a message for the whole family and time to share together.",
        buttonLabel: "See the calendar",
      },
      pt: {
        title: "Culto de Natal",
        body: "Convidamos você a celebrar o nascimento de Jesus conosco. Haverá música, uma palavra para toda a família e um tempo de comunhão.",
        buttonLabel: "Ver o calendário",
      },
    },
  },
  {
    startsInDays: 60,
    durationDays: 60,
    priority: 50,
    translations: {
      es: {
        title: "Horario de verano",
        body: "Durante el verano nos reunimos más temprano para cuidarnos del calor. Los cultos del domingo cambian de hora.",
      },
      en: {
        title: "Summer schedule",
        body: "During the summer we meet earlier to stay out of the heat. Sunday services change their time.",
      },
      pt: {
        title: "Horário de verão",
        body: "Durante o verão nos reunimos mais cedo para fugir do calor. Os cultos de domingo mudam de horário.",
      },
    },
  },
];
