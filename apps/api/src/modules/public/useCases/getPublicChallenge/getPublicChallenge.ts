import type { PublicChallengeDto } from "@ancla/contracts";
import { findChallengeSiteUrl, findChurchIdentity } from "../../data";
import {
  toPublicChallengeEditionDto,
  toPublicDevotionalSummaryDto,
} from "../../mappers";
import { loadChallengeCorpus } from "../loadChallengeCorpus";

/**
 * The challenge site's home: the active edition and its devotionals (scheduled ones as "next"),
 * or between editions the last one that ran, archived.
 */
export async function getPublicChallenge(
  organizationId: string,
  requestedLocale: string | undefined,
  now: Date = new Date(),
): Promise<PublicChallengeDto> {
  const [corpus, church, siteUrl] = await Promise.all([
    loadChallengeCorpus({ organizationId, requestedLocale, now }),
    findChurchIdentity(organizationId),
    findChallengeSiteUrl(organizationId),
  ]);
  return {
    locale: corpus.served.locale,
    church: { name: church?.name ?? "", url: church?.url ?? "" },
    siteUrl,
    timezone: corpus.timezone,
    edition: corpus.edition
      ? toPublicChallengeEditionDto(
          corpus.edition,
          corpus.served,
          corpus.images,
          corpus.archived,
        )
      : null,
    devotionals: corpus.entries.map((entry) =>
      toPublicDevotionalSummaryDto(entry, corpus),
    ),
  };
}
