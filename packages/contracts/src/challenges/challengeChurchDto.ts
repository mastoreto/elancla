import { z } from "zod";
import { PUBLIC_LOCALE_PATTERN } from "../public/publicSiteSettingsDto";
import {
  CHURCH_ADDRESS_MAX_LENGTH,
  CHURCH_CITY_MAX_LENGTH,
  CHURCH_CODE_ALPHABET,
  CHURCH_CODE_LENGTH,
  CHURCH_NAME_MAX_LENGTH,
  FAIR_PLAY_MESSAGE_MAX_LENGTH,
  PARTICIPANT_EMAIL_MAX_LENGTH,
} from "./challengeConstants";

/*
 * Churches (teams) of the challenge and the in-app administration (plan 1.15, devolutions 5 and 6).
 * Everyone reads the same challenge; the church only groups the ranking. Churches and their codes
 * are public information of the group: the address, the creator and the member emails never are.
 */

const CODE_PATTERN = new RegExp(
  `^[${CHURCH_CODE_ALPHABET}]{${CHURCH_CODE_LENGTH}}$`,
);

/** A church code as typed: case and spaces do not matter. */
export const churchCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(CODE_PATTERN, "The code has six letters or digits");

export const churchCodeParams = z.object({ code: churchCode });

export const CHURCH_ADMIN_ROLES = ["challenge", "church"] as const;
export type ChurchAdminRole = (typeof CHURCH_ADMIN_ROLES)[number];

/** `GET participants/churches/{code}`: enough to confirm before joining. */
export const churchPreviewDto = z.strictObject({
  name: z.string(),
  city: z.string(),
  country: z.string(),
});
export type ChurchPreviewDto = z.infer<typeof churchPreviewDto>;

/** The participant's own church, with the code to share. */
export const churchOwnDto = churchPreviewDto.extend({
  id: z.uuid(),
  code: z.string(),
  isHost: z.boolean(),
});
export type ChurchOwnDto = z.infer<typeof churchOwnDto>;

/** `GET participants/me/church`: the church (if any) and what the participant may administer. */
export const churchMeDto = z.strictObject({
  church: churchOwnDto.nullable(),
  adminRole: z.enum(CHURCH_ADMIN_ROLES).nullable(),
});
export type ChurchMeDto = z.infer<typeof churchMeDto>;

const text = (max: number) => z.string().trim().min(1).max(max);

/** `POST participants/churches`: creates a church; the creator joins it and administers it. */
export const createChurchBody = z.strictObject({
  name: text(CHURCH_NAME_MAX_LENGTH),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/),
  city: text(CHURCH_CITY_MAX_LENGTH),
  address: text(CHURCH_ADDRESS_MAX_LENGTH),
});
export type CreateChurchBody = z.infer<typeof createChurchBody>;

/** `PUT participants/me/church`. */
export const joinChurchBody = z.strictObject({ code: churchCode });
export type JoinChurchBody = z.infer<typeof joinChurchBody>;

const points = z.number().min(0).multipleOf(0.5);

/** One church an administrator can look at. */
export const adminChurchDto = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  city: z.string(),
  isHost: z.boolean(),
});
export type AdminChurchDto = z.infer<typeof adminChurchDto>;

/** `GET participants/admin`: what this participant administers. */
export const adminContextDto = z.strictObject({
  role: z.enum(CHURCH_ADMIN_ROLES),
  churches: z.array(adminChurchDto),
});
export type AdminContextDto = z.infer<typeof adminContextDto>;

/** `?churchId` picks one of the churches of the administrator (default: all they see). */
export const adminScopeQuery = z.object({ churchId: z.uuid().optional() });
export type AdminScopeQuery = z.infer<typeof adminScopeQuery>;

export const adminRankingRowDto = z.strictObject({
  position: z.number().int().min(1),
  participantId: z.uuid(),
  /** The chosen name, or a masked email: never the full email. */
  name: z.string(),
  churchName: z.string().nullable(),
  points,
  readings: z.number().int().min(0),
  quizzes: z.number().int().min(0),
  correctAnswers: z.number().int().min(0),
  leaves: z.number().int().min(0),
  penaltyPoints: points,
  /** Points of each released day of the edition, by day number (0 when nothing was done). */
  dayPoints: z.array(z.strictObject({ day: z.number().int(), points })),
  lastSeenAt: z.iso.datetime({ offset: true }),
});
export type AdminRankingRowDto = z.infer<typeof adminRankingRowDto>;

export const adminRankingDto = z.strictObject({
  days: z.array(z.number().int()),
  items: z.array(adminRankingRowDto),
});
export type AdminRankingDto = z.infer<typeof adminRankingDto>;

export const adminPenaltyDto = z.strictObject({
  attemptId: z.uuid(),
  participantId: z.uuid(),
  name: z.string(),
  churchName: z.string().nullable(),
  day: z.number().int().nullable(),
  leaves: z.number().int().min(0),
  /** What the leaves took off (0 once forgiven). */
  penaltyPoints: points,
  flagReason: z.string().nullable(),
  forgiven: z.boolean(),
  submittedAt: z.iso.datetime({ offset: true }),
});
export type AdminPenaltyDto = z.infer<typeof adminPenaltyDto>;

export const adminPenaltiesDto = z.strictObject({
  items: z.array(adminPenaltyDto),
});
export type AdminPenaltiesDto = z.infer<typeof adminPenaltiesDto>;

export const adminAttemptParams = z.object({ attemptId: z.uuid() });
export const adminChurchParams = z.object({ churchId: z.uuid() });

const messages = z.record(
  z.string().regex(PUBLIC_LOCALE_PATTERN),
  z.string().trim().max(FAIR_PLAY_MESSAGE_MAX_LENGTH),
);

/**
 * The fair-play notice of a church: shown before each quiz. An empty or missing text falls back to
 * the default of the apps; disabling it only hides the notice, the rules (time, leaves) still apply.
 */
export const fairPlaySettingsDto = z.strictObject({
  enabled: z.boolean(),
  messages,
});
export type FairPlaySettingsDto = z.infer<typeof fairPlaySettingsDto>;
export const updateFairPlayBody = fairPlaySettingsDto;
export type UpdateFairPlayBody = z.infer<typeof updateFairPlayBody>;

/** What a quiz screen needs of the participant's church to show (or skip) the notice. */
export const fairPlayNoticeDto = z.strictObject({
  enabled: z.boolean(),
  /** In the participant's language; `null` = the default text. */
  message: z.string().nullable(),
});
export type FairPlayNoticeDto = z.infer<typeof fairPlayNoticeDto>;

export const adminMemberDto = z.strictObject({
  participantId: z.uuid(),
  name: z.string(),
  role: z.enum(CHURCH_ADMIN_ROLES),
  churchName: z.string().nullable(),
});
export type AdminMemberDto = z.infer<typeof adminMemberDto>;

export const adminMembersDto = z.strictObject({
  items: z.array(adminMemberDto),
});
export type AdminMembersDto = z.infer<typeof adminMembersDto>;

/** `POST participants/admin/admins`: an existing account of the challenge, by email. */
export const addAdminBody = z.strictObject({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(PARTICIPANT_EMAIL_MAX_LENGTH)
    .pipe(z.email()),
  churchId: z.uuid().optional(),
});
export type AddAdminBody = z.infer<typeof addAdminBody>;

export const adminParticipantParams = z.object({ participantId: z.uuid() });

/** CRM: `/challenges/churches`. */
export const crmChurchDto = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  country: z.string(),
  city: z.string(),
  address: z.string(),
  code: z.string(),
  isHost: z.boolean(),
  status: z.enum(["active", "hidden"]),
  members: z.number().int().min(0),
  fairPlay: fairPlaySettingsDto,
  createdAt: z.iso.datetime({ offset: true }),
});
export type CrmChurchDto = z.infer<typeof crmChurchDto>;

export const crmChurchListDto = z.strictObject({
  items: z.array(crmChurchDto),
});
export type CrmChurchListDto = z.infer<typeof crmChurchListDto>;

export const crmChurchParams = z.object({ id: z.uuid() });

export const updateCrmChurchBody = z
  .strictObject({
    name: text(CHURCH_NAME_MAX_LENGTH),
    status: z.enum(["active", "hidden"]),
    fairPlay: fairPlaySettingsDto,
  })
  .partial();
export type UpdateCrmChurchBody = z.infer<typeof updateCrmChurchBody>;

/** CRM: makes an existing account a Challenge Admin (the first one is added here). */
export const crmAddChallengeAdminBody = z.strictObject({
  email: addAdminBody.shape.email,
});
export type CrmAddChallengeAdminBody = z.infer<typeof crmAddChallengeAdminBody>;
