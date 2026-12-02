import {
  AUDIT_ACTIONS,
  type EpisodeLinksBody,
  type ManualEpisodePlatform,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError, ValidationError } from "../../../../core/errors";
import { isUniqueViolation } from "../../../editorial";
import {
  findEpisodeLinks,
  findEpisodeRow,
  type NewManualLink,
  replaceManualLinks,
} from "../../data";
import { deriveManualLinkId, EpisodeLinkTakenError } from "../../domain";

const PLATFORM_ROWS = {
  spotify: "SPOTIFY",
  apple_podcasts: "APPLE_PODCASTS",
} as const satisfies Record<ManualEpisodePlatform, NewManualLink["platform"]>;

function toManualLinks(links: EpisodeLinksBody["links"]): NewManualLink[] {
  return links.map(({ platform, url }, index) => {
    const externalId = deriveManualLinkId(platform, url);
    if (externalId === null) {
      throw new ValidationError("A link does not point to an episode", [
        { path: `links.${index}.url`, message: "The link names no episode" },
      ]);
    }
    return { platform: PLATFORM_ROWS[platform], externalId, url };
  });
}

const manualOnly = <Link extends { platform: string; url: string }>(
  links: readonly Link[],
): { platform: string; url: string }[] =>
  links
    .filter(({ platform }) => platform !== "YOUTUBE")
    .map(({ platform, url }) => ({ platform, url }));

/**
 * Replaces the manual links (Spotify, Apple Podcasts) of an episode with the ones sent; an empty
 * list removes them. The YouTube link is its identity and is not touched here. A link another
 * episode already holds is a 409 `link_already_used`. The change is audited.
 */
export async function updateEpisodeLinks(
  ctx: AuthenticatedContext,
  id: string,
  body: EpisodeLinksBody,
): Promise<void> {
  const links = toManualLinks(body.links);
  try {
    await withTransaction(db, async (tx) => {
      if (!(await findEpisodeRow(tx, ctx.organizationId, id))) {
        throw new NotFoundError("The episode was not found");
      }
      const before = manualOnly(
        await findEpisodeLinks(tx, ctx.organizationId, id),
      );
      await replaceManualLinks(tx, ctx.organizationId, id, links);
      await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
        action: AUDIT_ACTIONS.podcastEpisode.linksUpdated,
        entity: { type: "podcastEpisode", id },
        before: { links: before },
        after: { links: manualOnly(links) },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new EpisodeLinkTakenError();
    throw error;
  }
}
