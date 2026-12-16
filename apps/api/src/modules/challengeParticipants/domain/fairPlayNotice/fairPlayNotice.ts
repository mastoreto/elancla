import type { FairPlayNoticeDto } from "@ancla/contracts";

interface ChurchFairPlay {
  fairPlayEnabled: boolean;
  /** `{ [locale]: text }` as stored. */
  fairPlayMessages: unknown;
}

const isMessageMap = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The church's own messages by language, ignoring anything that is not a non-empty text. */
export function readFairPlayMessages(value: unknown): Record<string, string> {
  if (!isMessageMap(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([locale, text]) =>
      typeof text === "string" && text.trim() !== "" ? [[locale, text]] : [],
    ),
  );
}

/**
 * What the quiz gate shows a participant: whether to show the notice, and the church's text in
 * their language (or in the church's default one). `null` = the app's default text. A person
 * without a church gets the default notice.
 */
export function resolveFairPlayNotice(
  church: ChurchFairPlay | null,
  locale: string,
  defaultLocale: string,
): FairPlayNoticeDto {
  if (!church) return { enabled: true, message: null };
  const messages = readFairPlayMessages(church.fairPlayMessages);
  return {
    enabled: church.fairPlayEnabled,
    message: messages[locale] ?? messages[defaultLocale] ?? null,
  };
}
