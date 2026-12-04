// Dev data for the podcasts (phase 1.7d). The seed never touches the network: the Spotify link is
// typed by hand, like the CRM does, and does not resolve.

/** Team member that hosts the show (the PODCAST_HOST role goes on the existing profile). */
export const SEED_PODCAST_HOST_NAME = "Pr. Martín Recalde";

export const SEED_PODCAST_HOST_TITLES: Record<string, string> = {
  es: "Conductor del podcast",
  en: "Podcast host",
  pt: "Apresentador do podcast",
};

export const SEED_PODCAST_SHOW = {
  names: {
    es: "Conversaciones con propósito",
    en: "Conversations with purpose",
    pt: "Conversas com propósito",
  },
  slugs: {
    es: "conversaciones-con-proposito",
    en: "conversations-with-purpose",
    pt: "conversas-com-proposito",
  },
  descriptions: {
    es: "Charlas sencillas sobre la fe, la familia y el día a día, con invitados de la comunidad.",
    en: "Simple talks about faith, family and everyday life, with guests from the community.",
    pt: "Conversas simples sobre fé, família e o dia a dia, com convidados da comunidade.",
  },
} as const;

export interface SeedPodcastEpisode {
  key: string;
  season: number;
  number: number;
  /** `YYYY-MM-DD`: the day it was published and went live. */
  publishedOn: string;
  guests: string[];
  /** Manual link to the episode on Spotify, when it has one. */
  spotifyEpisodeId?: string;
  translations: Record<string, { title: string; description: string }>;
}

export const SEED_PODCAST_EPISODES: readonly SeedPodcastEpisode[] = [
  {
    key: "faith-at-home",
    season: 1,
    number: 1,
    publishedOn: "2026-09-20",
    guests: ["Laura y Diego Fernández"],
    spotifyEpisodeId: "4rOoJ6Egrf8K2IrywzwOMk",
    translations: {
      es: {
        title: "La fe en casa",
        description:
          "Conversamos con una pareja de la congregación sobre cómo cultivar la fe en familia sin que se vuelva una obligación.",
      },
      en: {
        title: "Faith at home",
        description:
          "We talk with a couple from the congregation about growing faith as a family without it becoming a chore.",
      },
      pt: {
        title: "A fé em casa",
        description:
          "Conversamos com um casal da congregação sobre como cultivar a fé em família sem que vire uma obrigação.",
      },
    },
  },
  {
    key: "rest-and-work",
    season: 1,
    number: 2,
    publishedOn: "2026-10-18",
    guests: [],
    translations: {
      es: {
        title: "Descanso y trabajo",
        description:
          "Un episodio breve sobre el descanso, el cansancio y cómo ordenar la semana a la luz de las Escrituras.",
      },
      en: {
        title: "Rest and work",
        description:
          "A short episode about rest, tiredness and how to order the week in the light of Scripture.",
      },
      pt: {
        title: "Descanso e trabalho",
        description:
          "Um episódio curto sobre o descanso, o cansaço e como organizar a semana à luz das Escrituras.",
      },
    },
  },
];
