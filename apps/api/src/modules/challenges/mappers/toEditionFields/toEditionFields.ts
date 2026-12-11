import type { CreateChallengeEditionBody } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import type { EditionFields } from "../../data";
import { fromCalendarDate } from "../../domain";

/** The body of an edition as the columns the repository writes. */
export function toEditionFields(
  body: CreateChallengeEditionBody,
): EditionFields {
  return {
    year: body.year,
    startsOn: fromCalendarDate(body.startsOn),
    endsOn: fromCalendarDate(body.endsOn),
    readings: body.readings as unknown as Prisma.InputJsonValue,
    coverMediaId: body.coverMediaId,
    coverAlt: body.coverAlt,
    badgeMediaId: body.badgeMediaId,
    reminderDefaultHour: body.reminderDefaultHour,
    releaseMode: body.releaseMode,
    releaseHour: body.releaseHour,
    translations: body.translations,
  };
}
