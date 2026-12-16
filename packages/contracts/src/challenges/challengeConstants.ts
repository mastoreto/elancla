/** Limits of the summer challenge (D-61); the CRM forms use the same values. */
export const CHALLENGE_YEAR_MIN = 2000;
export const CHALLENGE_YEAR_MAX = 2100;
export const CHALLENGE_TITLE_MAX_LENGTH = 120;
export const CHALLENGE_SUBTITLE_MAX_LENGTH = 160;
export const CHALLENGE_DESCRIPTION_MAX_LENGTH = 600;
export const CHALLENGE_SEO_DESCRIPTION_MAX_LENGTH = 160;
export const CHALLENGE_READINGS_MAX_COUNT = 6;
export const CHALLENGE_COVER_ALT_MAX_LENGTH = 200;

export const DEVOTIONAL_TITLE_MAX_LENGTH = 140;
export const DEVOTIONAL_SLUG_MAX_LENGTH = 80;
export const DEVOTIONAL_EXCERPT_MAX_LENGTH = 300;
export const DEVOTIONAL_SEO_DESCRIPTION_MAX_LENGTH = 160;
export const DEVOTIONAL_DAY_MAX = 366;
export const DEVOTIONAL_READING_MINUTES_MAX = 120;

export const CHALLENGE_BADGE_NAME_MAX_LENGTH = 80;
/** The hour (0–23, church time zone) a reminder goes out when the person did not pick one. */
export const CHALLENGE_REMINDER_DEFAULT_HOUR = 7;
export const CHALLENGE_REMINDER_HOUR_MAX = 23;
/** Reminders per person, each with its own hour, minutes and switch. */
export const CHALLENGE_REMINDERS_MAX = 3;
/** Minutes are picked in steps of five. */
export const CHALLENGE_REMINDER_MINUTE_STEP = 5;
export const CHALLENGE_REMINDER_ID_MAX_LENGTH = 40;

/** DAILY releases day N on `startsOn + N - 1`; ALL_AT_START releases every day on `startsOn`. */
export const CHALLENGE_RELEASE_MODES = ["DAILY", "ALL_AT_START"] as const;
export type ChallengeReleaseMode = (typeof CHALLENGE_RELEASE_MODES)[number];
/** The hour (0–23, church time zone) a day is released when the edition does not say otherwise. */
export const CHALLENGE_RELEASE_DEFAULT_HOUR = 6;
export const CHALLENGE_RELEASE_HOUR_MAX = 23;

/** What the CRM shows of an edition's life; derived, never stored. */
export const CHALLENGE_EDITION_STATUSES = [
  "live",
  "paused",
  "draft",
  "finished",
] as const;
export type ChallengeEditionStatus =
  (typeof CHALLENGE_EDITION_STATUSES)[number];

export const CHALLENGE_DEVOTIONAL_KINDS = ["article", "quiz"] as const;
export type ChallengeDevotionalKind =
  (typeof CHALLENGE_DEVOTIONAL_KINDS)[number];

export const DEVOTIONAL_QUIZ_MIN_QUESTIONS = 2;
export const DEVOTIONAL_QUIZ_MAX_QUESTIONS = 4;
/** Questions a participant answers in one attempt, picked from the day's bank (plan 1.14). */
export const QUIZ_QUESTIONS_PER_ATTEMPT = 5;
/** The most answers an attempt can carry: the bank's picks or the author's whole quiz. */
export const QUIZ_ATTEMPT_MAX_QUESTIONS = 10;
export const DEVOTIONAL_QUIZ_MIN_OPTIONS = 2;
export const DEVOTIONAL_QUIZ_MAX_OPTIONS = 4;
export const DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH = 240;
export const DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH = 140;
export const DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH = 400;

/** Participants (D-62). */
export const PARTICIPANT_TOKEN_MAX_LENGTH = 128;
export const PARTICIPANT_DISPLAY_NAME_MAX_LENGTH = 60;
export const PARTICIPANT_EMAIL_MAX_LENGTH = 254;
export const PARTICIPANT_EMAIL_CODE_LENGTH = 6;
export const PUSH_ENDPOINT_MAX_LENGTH = 2048;
export const PUSH_KEY_MAX_LENGTH = 256;
export const TIMEZONE_MAX_LENGTH = 64;
export const CHALLENGE_DAYS_PER_WEEK = 7;

/** Churches of the challenge (plan 1.15). The code skips look-alikes: no 0/O and no 1/I. */
export const CHURCH_CODE_LENGTH = 6;
export const CHURCH_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CHURCH_NAME_MAX_LENGTH = 80;
export const CHURCH_CITY_MAX_LENGTH = 60;
export const CHURCH_ADDRESS_MAX_LENGTH = 120;
export const FAIR_PLAY_MESSAGE_MAX_LENGTH = 600;
/** How many churches one person may create in a day. */
export const CHURCH_CREATE_DAILY_LIMIT = 3;
