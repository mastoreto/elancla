import {
  type EpisodeLinksBody,
  episodeLinksBody,
  MANUAL_EPISODE_LINK_HOSTS,
  MANUAL_EPISODE_PLATFORMS,
  type ManualEpisodePlatform,
  type PlatformLinkDto,
} from "@ancla/contracts";
import type { EpisodeLinksErrors, EpisodeLinksValues } from "../../types";

export const MANUAL_PLATFORM_LABELS: Record<ManualEpisodePlatform, string> = {
  spotify: "Spotify",
  apple_podcasts: "Apple Podcasts",
};

/** The inputs of the manual links: the URL each platform has, empty where there is none. */
export function toLinksFormValues(links: readonly PlatformLinkDto[]): EpisodeLinksValues {
  const urlOf = (platform: ManualEpisodePlatform): string =>
    links.find((link) => link.platform === platform)?.url ?? "";
  return { spotify: urlOf("spotify"), apple_podcasts: urlOf("apple_podcasts") };
}

/** The body to send: the platforms with something typed, trimmed; the rest are removed. */
export function toEpisodeLinksBody(values: EpisodeLinksValues): EpisodeLinksBody {
  return {
    links: MANUAL_EPISODE_PLATFORMS.map((platform) => ({
      platform,
      url: values[platform].trim(),
    })).filter((link) => link.url !== ""),
  };
}

function describeLinkProblem(platform: ManualEpisodePlatform): string {
  const hosts = MANUAL_EPISODE_LINK_HOSTS[platform].join(", ");
  return `Pega un enlace https de ${MANUAL_PLATFORM_LABELS[platform]} (${hosts}).`;
}

/** Field errors for what would be sent; empty when every typed link belongs to its platform. */
export function validateEpisodeLinks(values: EpisodeLinksValues): EpisodeLinksErrors {
  const body = toEpisodeLinksBody(values);
  const result = episodeLinksBody.safeParse(body);
  const errors: EpisodeLinksErrors = {};
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const [root, index] = issue.path;
    const link = root === "links" && typeof index === "number" ? body.links[index] : undefined;
    if (link) errors[link.platform] ??= describeLinkProblem(link.platform);
  }
  return errors;
}

export function hasEpisodeLinksErrors(errors: EpisodeLinksErrors): boolean {
  return Object.keys(errors).length > 0;
}
