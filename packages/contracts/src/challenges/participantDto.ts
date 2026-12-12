import { z } from "zod";
import { PUBLIC_LOCALE_PATTERN } from "../public/publicSiteSettingsDto";
import {
  PARTICIPANT_DISPLAY_NAME_MAX_LENGTH,
  PARTICIPANT_EMAIL_CODE_LENGTH,
  PARTICIPANT_EMAIL_MAX_LENGTH,
} from "./challengeConstants";

/*
 * Participants of the challenge (D-62), through the challenge site (D-63). A participant is
 * anonymous until they verify an email; they never see one another. The token goes in the
 * `X-Participant-Token` header and is only returned when it is issued.
 */

export const PARTICIPANT_TOKEN_HEADER = "x-participant-token";
/** Set by the challenge site with the visitor's address; trusted only with a CHALLENGE key. */
export const CHALLENGE_CLIENT_IP_HEADER = "x-challenge-client-ip";

export const PARTICIPANT_CLIENTS = ["web", "android"] as const;
export type ParticipantClient = (typeof PARTICIPANT_CLIENTS)[number];

// A Google ID token is a JWT of about 1 KB; this leaves room without accepting arbitrary blobs.
const GOOGLE_ID_TOKEN_MAX_LENGTH = 4096;

const locale = z.string().regex(PUBLIC_LOCALE_PATTERN);
const displayName = z
  .string()
  .trim()
  .min(1)
  .max(PARTICIPANT_DISPLAY_NAME_MAX_LENGTH);
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(PARTICIPANT_EMAIL_MAX_LENGTH)
  .pipe(z.email());

/** `POST participants`: a new anonymous participant. */
export const createParticipantBody = z.strictObject({
  locale,
  client: z.enum(PARTICIPANT_CLIENTS),
});
export type CreateParticipantBody = z.infer<typeof createParticipantBody>;

/** The participant as they see themselves: their own email only, never anyone else's. */
export const participantMeDto = z.strictObject({
  registered: z.boolean(),
  email: z.string().nullable(),
  displayName: z.string().nullable(),
  locale: z.string(),
  /** Whether the public ranking shows their name (off by default: it reads "Anónimo"). */
  showNameInRanking: z.boolean(),
});
export type ParticipantMeDto = z.infer<typeof participantMeDto>;

/** `POST participants` and `POST participants/email-code/verify`: a token for this device. */
export const participantSessionDto = z.strictObject({
  token: z.string(),
  participant: participantMeDto,
});
export type ParticipantSessionDto = z.infer<typeof participantSessionDto>;

/** `PATCH participants/me`. */
export const updateParticipantBody = z
  .strictObject({ displayName: displayName.nullable(), locale })
  .partial();
export type UpdateParticipantBody = z.infer<typeof updateParticipantBody>;

/** `PATCH participants/preferences`. */
export const updateParticipantPreferencesBody = z.strictObject({
  showNameInRanking: z.boolean(),
});
export type UpdateParticipantPreferencesBody = z.infer<
  typeof updateParticipantPreferencesBody
>;

/**
 * `POST participants/email-code`: sends a code. One flow for "save my progress" and "sign in on
 * this device": the answer is the same whether the email is known or not.
 */
export const requestEmailCodeBody = z.strictObject({
  email,
  displayName: displayName.optional(),
});
export type RequestEmailCodeBody = z.infer<typeof requestEmailCodeBody>;

export const emailCodeAcceptedDto = z.strictObject({
  accepted: z.literal(true),
});
export type EmailCodeAcceptedDto = z.infer<typeof emailCodeAcceptedDto>;

/**
 * `POST participants/email-code/verify`. A new email is attached to the calling participant; a
 * known one signs this device in, moving its anonymous progress to that participant.
 */
export const verifyEmailCodeBody = z.strictObject({
  email,
  code: z.string().regex(new RegExp(`^\\d{${PARTICIPANT_EMAIL_CODE_LENGTH}}$`)),
});
export type VerifyEmailCodeBody = z.infer<typeof verifyEmailCodeBody>;

/**
 * `POST participants/google`: the ID token Google issued to this device. It does what a verified
 * email code does, with the email the token proves. `name` is a fallback for tokens without one.
 */
export const googleSignInBody = z.strictObject({
  idToken: z.string().min(1).max(GOOGLE_ID_TOKEN_MAX_LENGTH),
  name: displayName.optional(),
});
export type GoogleSignInBody = z.infer<typeof googleSignInBody>;
