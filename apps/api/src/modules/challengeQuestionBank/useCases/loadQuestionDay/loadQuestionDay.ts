import { db } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { findDevotionalRow } from "../../../challenges";
import { findLiveRevision, findWorkingRevision } from "../../../editorial";
import { findOrganizationLocales } from "../../../public";
import {
  type DevotionalContext,
  devotionalContextFromSnapshot,
} from "../../domain";

export interface QuestionDay {
  devotionalId: string;
  /** The language of the bank: the church's default. */
  locale: string;
  /** What the model reads; `null` while the day has no passage or body text. */
  context: DevotionalContext | null;
}

/**
 * A day of the church and what its questions are written from: the revision being edited, else the
 * published one (the pastoral generates before publishing). 404 when the day is not the church's.
 */
export async function loadQuestionDay(
  organizationId: string,
  devotionalId: string,
): Promise<QuestionDay> {
  const [devotional, organization] = await Promise.all([
    findDevotionalRow(db, organizationId, devotionalId),
    findOrganizationLocales(organizationId),
  ]);
  if (!devotional || !organization) {
    throw new NotFoundError("The devotional was not found");
  }
  const key = {
    organizationId,
    contentType: "CHALLENGE_DEVOTIONAL",
    entityId: devotionalId,
  } as const;
  const revision =
    (await findWorkingRevision(db, key)) ?? (await findLiveRevision(db, key));
  return {
    devotionalId,
    locale: organization.defaultLocale,
    context: devotionalContextFromSnapshot(
      revision?.snapshot,
      organization.defaultLocale,
    ),
  };
}
