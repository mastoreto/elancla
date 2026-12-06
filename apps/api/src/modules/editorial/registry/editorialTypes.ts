import {
  announcementSnapshot,
  blogPostDraftSnapshot,
  blogPostSnapshot,
  challengeDevotionalDraftSnapshot,
  challengeDevotionalSnapshot,
  type EditorialContentTypeParam,
  eventSnapshot,
  ministrySnapshot,
  PERMISSIONS,
  type Permission,
  podcastEpisodeSnapshot,
  sermonSnapshot,
  simplePageSnapshot,
} from "@ancla/contracts";
import type { EditorialContentType, Prisma } from "@ancla/db";
import type { z } from "zod";
import type { Access, AuthenticatedContext } from "../../../core/context";
import { announcementBeforeGoLive, announcementExists } from "./announcement";
import {
  blogPostBeforeGoLive,
  blogPostExists,
  blogPostsVisibleTo,
  blogPostVisibleTo,
  completeBlogPostDraft,
} from "./blogPost";
import {
  challengeDevotionalBeforeGoLive,
  challengeDevotionalExists,
} from "./challengeDevotional";
import {
  eventBeforeGoLive,
  eventExists,
  eventsVisibleTo,
  eventUsersWhoCanSee,
  eventVisibleTo,
} from "./event";
import { ministryBeforeGoLive, ministryExists } from "./ministry";
import {
  podcastEpisodeBeforeGoLive,
  podcastEpisodeExists,
} from "./podcastEpisode";
import { sermonBeforeGoLive, sermonExists } from "./sermon";
import { assertSimplePageSlugsFree, simplePageExists } from "./simplePage";
import { validateSnapshotLocales } from "./validateSnapshotLocales";

export type EditorialPermissionKind = "view" | "edit" | "publish";

export interface OrganizationLocales {
  locales: string[];
  defaultLocale: string;
}

/** What a type's `completeDraft` hook sees: the parsed draft about to be stored. */
export interface CompleteDraftContext {
  tx: Prisma.TransactionClient;
  ctx: AuthenticatedContext;
  entityId: string;
  snapshot: Record<string, unknown>;
  /** The snapshots the entity already has, the one being edited first. */
  previous: Record<string, unknown>[];
}

/** What a type's `beforeGoLive` hook sees: the revision about to become the live one. */
export interface GoLiveContext {
  tx: Prisma.TransactionClient;
  organizationId: string;
  entityId: string;
  snapshot: Record<string, unknown>;
  /** The instant of the transition; hooks use it instead of reading the clock (testable). */
  now: Date;
}

export interface EditorialTypeDefinition {
  contentType: EditorialContentType;
  /** Spelled the way the URL does. */
  param: EditorialContentTypeParam;
  /** What the content is called inside an email: "una entrada del blog". */
  label: string;
  permissions: Record<EditorialPermissionKind, Permission>;
  /** The content belongs to a ministry: a ministry-scoped grant only reaches the user's own. */
  ministryScoped: boolean;
  snapshotSchema: z.ZodType<Record<string, unknown>>;
  /**
   * Types whose drafts may be incomplete: what saving a draft requires. `snapshotSchema` is then
   * enforced when the revision leaves the draft state (submit, publish, approve, resume).
   */
  draftSchema?: z.ZodType<Record<string, unknown>>;
  /** Where the CRM shows this entity, for the links in emails and in the inbox. */
  crmPath(entityId: string): string;
  /** Types whose entity is a row of its own: an id that matches nothing is a 404. */
  entityExists?(
    tx: Prisma.TransactionClient,
    organizationId: string,
    entityId: string,
  ): Promise<boolean>;
  /**
   * Types whose entities are not for every reader (internal events, other people's posts): `false` makes every route on
   * the entity a 404 for this user.
   */
  entityVisibleTo?(
    tx: Prisma.TransactionClient,
    organizationId: string,
    entityId: string,
    access: Access,
    userId: string,
  ): Promise<boolean>;
  /** `entityVisibleTo` for many entities at once (the inbox): the ids this access may see. */
  entitiesVisibleTo?(
    tx: Prisma.TransactionClient,
    organizationId: string,
    entityIds: readonly string[],
    access: Access,
    userId: string,
  ): Promise<Set<string>>;
  /** Of these users, the ones who may see the entity (who an email may mention it to). */
  usersWhoCanSee?(
    tx: Prisma.TransactionClient,
    organizationId: string,
    entityId: string,
    userIds: readonly string[],
  ): Promise<Set<string>>;
  /** Fills what the system decides, not the author, before a draft is stored. */
  completeDraft?(
    context: CompleteDraftContext,
  ): Promise<Record<string, unknown>>;
  /** Runs in the transaction of publish, approve and resume; throws to refuse going live. */
  beforeGoLive?(context: GoLiveContext): Promise<void>;
  /** Rules that depend on the organization; a message means the snapshot is a 400. */
  validateSnapshot?(
    snapshot: Record<string, unknown>,
    organization: OrganizationLocales,
  ): string | null;
}

/** Each phase that adopts the workflow adds its type here (and a value to the Prisma enum). */
export const EDITORIAL_TYPES: Record<
  EditorialContentTypeParam,
  EditorialTypeDefinition
> = {
  "blog-post": {
    contentType: "BLOG_POST",
    param: "blog-post",
    label: "una entrada del blog",
    permissions: {
      view: PERMISSIONS.blogPosts.view,
      edit: PERMISSIONS.blogPosts.edit,
      publish: PERMISSIONS.blogPosts.publish,
    },
    ministryScoped: false,
    snapshotSchema: blogPostSnapshot,
    draftSchema: blogPostDraftSnapshot,
    crmPath: (entityId) => `/blog/${entityId}`,
    entityExists: blogPostExists,
    entityVisibleTo: blogPostVisibleTo,
    entitiesVisibleTo: blogPostsVisibleTo,
    completeDraft: completeBlogPostDraft,
    beforeGoLive: blogPostBeforeGoLive,
    validateSnapshot: validateSnapshotLocales,
  },
  ministry: {
    contentType: "MINISTRY",
    param: "ministry",
    label: "el perfil de un ministerio",
    permissions: {
      view: PERMISSIONS.ministryProfile.view,
      edit: PERMISSIONS.ministryProfile.edit,
      publish: PERMISSIONS.ministryProfile.publish,
    },
    ministryScoped: true,
    snapshotSchema: ministrySnapshot,
    crmPath: (entityId) => `/ministries/${entityId}`,
    entityExists: ministryExists,
    beforeGoLive: ministryBeforeGoLive,
    validateSnapshot: validateSnapshotLocales,
  },
  "simple-page": {
    contentType: "SIMPLE_PAGE",
    param: "simple-page",
    label: "una página del sitio",
    permissions: {
      view: PERMISSIONS.pages.view,
      edit: PERMISSIONS.pages.edit,
      publish: PERMISSIONS.pages.publish,
    },
    ministryScoped: false,
    snapshotSchema: simplePageSnapshot,
    crmPath: (entityId) => `/website/pages/${entityId}`,
    entityExists: simplePageExists,
    beforeGoLive: assertSimplePageSlugsFree,
    validateSnapshot: validateSnapshotLocales,
  },
  event: {
    contentType: "EVENT",
    param: "event",
    label: "un evento del calendario",
    permissions: {
      view: PERMISSIONS.events.view,
      edit: PERMISSIONS.events.edit,
      publish: PERMISSIONS.events.publish,
    },
    ministryScoped: false,
    snapshotSchema: eventSnapshot,
    crmPath: (entityId) => `/calendar/events/${entityId}`,
    entityExists: eventExists,
    entityVisibleTo: eventVisibleTo,
    entitiesVisibleTo: eventsVisibleTo,
    usersWhoCanSee: eventUsersWhoCanSee,
    beforeGoLive: eventBeforeGoLive,
    validateSnapshot: validateSnapshotLocales,
  },
  sermon: {
    contentType: "SERMON",
    param: "sermon",
    label: "un sermón",
    permissions: {
      view: PERMISSIONS.sermons.view,
      edit: PERMISSIONS.sermons.edit,
      publish: PERMISSIONS.sermons.publish,
    },
    ministryScoped: false,
    snapshotSchema: sermonSnapshot,
    crmPath: (entityId) => `/sermons/${entityId}`,
    entityExists: sermonExists,
    beforeGoLive: sermonBeforeGoLive,
    validateSnapshot: validateSnapshotLocales,
  },
  "podcast-episode": {
    contentType: "PODCAST_EPISODE",
    param: "podcast-episode",
    label: "un episodio de podcast",
    permissions: {
      view: PERMISSIONS.podcasts.view,
      edit: PERMISSIONS.podcasts.edit,
      publish: PERMISSIONS.podcasts.publish,
    },
    ministryScoped: false,
    snapshotSchema: podcastEpisodeSnapshot,
    crmPath: (entityId) => `/podcasts/episodes/${entityId}`,
    entityExists: podcastEpisodeExists,
    beforeGoLive: podcastEpisodeBeforeGoLive,
    validateSnapshot: validateSnapshotLocales,
  },
  announcement: {
    contentType: "ANNOUNCEMENT",
    param: "announcement",
    label: "un aviso del sitio",
    permissions: {
      view: PERMISSIONS.announcements.view,
      edit: PERMISSIONS.announcements.edit,
      publish: PERMISSIONS.announcements.publish,
    },
    ministryScoped: false,
    snapshotSchema: announcementSnapshot,
    crmPath: (entityId) => `/announcements/${entityId}`,
    entityExists: announcementExists,
    beforeGoLive: announcementBeforeGoLive,
    validateSnapshot: validateSnapshotLocales,
  },
  "challenge-devotional": {
    contentType: "CHALLENGE_DEVOTIONAL",
    param: "challenge-devotional",
    label: "un devocional del Desafío de verano",
    permissions: {
      view: PERMISSIONS.challenges.view,
      edit: PERMISSIONS.challenges.edit,
      publish: PERMISSIONS.challenges.publish,
    },
    ministryScoped: false,
    snapshotSchema: challengeDevotionalSnapshot,
    draftSchema: challengeDevotionalDraftSnapshot,
    crmPath: (entityId) => `/challenges/devotionals/${entityId}`,
    entityExists: challengeDevotionalExists,
    beforeGoLive: challengeDevotionalBeforeGoLive,
    validateSnapshot: validateSnapshotLocales,
  },
};

export const EDITORIAL_CONTENT_TYPE_LIST: readonly EditorialTypeDefinition[] =
  Object.values(EDITORIAL_TYPES);

export function findEditorialType(
  param: string,
): EditorialTypeDefinition | undefined {
  return (EDITORIAL_TYPES as Record<string, EditorialTypeDefinition>)[param];
}

export function editorialTypeOf(
  contentType: EditorialContentType,
): EditorialTypeDefinition {
  const found = EDITORIAL_CONTENT_TYPE_LIST.find(
    (definition) => definition.contentType === contentType,
  );
  if (!found) throw new Error(`Unregistered editorial type ${contentType}`);
  return found;
}
