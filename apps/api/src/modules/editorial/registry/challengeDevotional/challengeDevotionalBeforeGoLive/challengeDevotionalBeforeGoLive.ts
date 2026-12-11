import type { GoLiveContext } from "../../editorialTypes";
import { assertSlugsFree, assertSlugsLocked } from "../../slugs";
import { assertDevotionalAuthorValid } from "../assertDevotionalAuthorValid";
import { assertDevotionalDayFree } from "../assertDevotionalDayFree";
import { assertDevotionalKindValid } from "../assertDevotionalKindValid";
import { assertDevotionalMediaValid } from "../assertDevotionalMediaValid";
import { fixDevotionalFirstLiveAt } from "../fixDevotionalFirstLiveAt";

/**
 * Everything a devotional must satisfy to go live (publish, approve, resume), in the transaction
 * of the transition. The checks come first; `firstLiveAt` is only set once all of them passed.
 */
export async function challengeDevotionalBeforeGoLive(
  context: GoLiveContext,
): Promise<void> {
  await assertDevotionalAuthorValid(context);
  await assertDevotionalKindValid(context);
  await assertDevotionalMediaValid(context);
  await assertSlugsFree(context, "CHALLENGE_DEVOTIONAL");
  await assertSlugsLocked(context, "CHALLENGE_DEVOTIONAL");
  await assertDevotionalDayFree(context);
  await fixDevotionalFirstLiveAt(context);
}
