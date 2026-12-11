import type { ChallengeDevotionalSnapshot } from "@ancla/contracts";
import type { GoLiveContext } from "../../editorialTypes";
import {
  DevotionalQuizRequiredError,
  InvalidLinkedDevotionalError,
} from "../errors";

/** The kind of a stored snapshot; snapshots from before kinds existed are articles. */
const kindOf = (snapshot: unknown): string =>
  (snapshot as { kind?: string }).kind ?? "article";

async function assertQuizHasQuestions({
  tx,
  organizationId,
  snapshot,
}: GoLiveContext): Promise<void> {
  const { translations } = snapshot as unknown as ChallengeDevotionalSnapshot;
  const organization = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { defaultLocale: true },
  });
  const locale = organization?.defaultLocale ?? "";
  if (!translations[locale]?.quiz)
    throw new DevotionalQuizRequiredError(locale);
}

/** The linked devotional is another one, of the same edition, whose latest revision is an article. */
async function assertLinkedIsArticleOfEdition({
  tx,
  organizationId,
  entityId,
  snapshot,
}: GoLiveContext): Promise<void> {
  const { linkedDevotionalId } =
    snapshot as unknown as ChallengeDevotionalSnapshot;
  if (!linkedDevotionalId) return;
  if (linkedDevotionalId === entityId) throw new InvalidLinkedDevotionalError();
  const [own, linked] = await Promise.all([
    tx.challengeDevotional.findFirst({
      where: { id: entityId, organizationId },
      select: { editionId: true },
    }),
    tx.challengeDevotional.findFirst({
      where: { id: linkedDevotionalId, organizationId },
      select: { editionId: true },
    }),
  ]);
  if (!own || !linked || own.editionId !== linked.editionId) {
    throw new InvalidLinkedDevotionalError();
  }
  const latest = await tx.contentRevision.findFirst({
    where: {
      organizationId,
      contentType: "CHALLENGE_DEVOTIONAL",
      entityId: linkedDevotionalId,
    },
    orderBy: { number: "desc" },
    select: { snapshot: true },
  });
  if (!latest || kindOf(latest.snapshot) !== "article") {
    throw new InvalidLinkedDevotionalError();
  }
}

/**
 * Rules of the kind of a devotional that a static schema cannot know: a quiz has its questions in
 * the default language, and the article it is linked to is of the same edition (400).
 */
export async function assertDevotionalKindValid(
  context: GoLiveContext,
): Promise<void> {
  if (kindOf(context.snapshot) === "quiz") {
    await assertQuizHasQuestions(context);
  }
  await assertLinkedIsArticleOfEdition(context);
}
