import { YOUTUBE_CHANNEL_ID_PATTERN } from "@ancla/contracts";

const INVALID_CHANNEL_ID_MESSAGE =
  "Es el ID del canal, no su enlace: empieza con UC y tiene 24 caracteres.";

/** Why a YouTube channel id cannot be saved; `undefined` when it is fine. Blank means "none". */
export function youtubeChannelIdError(channelId: string): string | undefined {
  const trimmed = channelId.trim();
  if (trimmed === "" || YOUTUBE_CHANNEL_ID_PATTERN.test(trimmed)) return undefined;
  return INVALID_CHANNEL_ID_MESSAGE;
}
