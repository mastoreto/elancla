import type { PlatformLinkDto } from "@ancla/contracts";

/** The YouTube link of an episode, if it has one (manual links carry no video data). */
export function youtubeLinkOf(links: readonly PlatformLinkDto[]): PlatformLinkDto | null {
  return links.find((link) => link.platform === "youtube") ?? null;
}
