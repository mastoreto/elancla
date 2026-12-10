import {
  EDITABLE_PERSON_CONTEXTS,
  type EditablePersonContext,
  type PersonProfileDto,
  type PersonRoleDto,
  type UpsertPersonProfileBody,
} from "@ancla/contracts";
import { toNullableText } from "@/app/(dashboard)/website/utils/toNullableText";
import type { PersonFormValues, RoleFormValues, RoleStatFormValues } from "../../types";

export const TEAM_CONTEXT = "team" as const;
export const BLOG_AUTHOR_CONTEXT = "blog-author" as const;
export const PREACHER_CONTEXT = "preacher" as const;
export const PODCAST_HOST_CONTEXT = "podcast-host" as const;

const NEW_PERSON_ROLE_ORDER = "0";
/** Contexts that have a section in the form; any other editable role is kept as it is. */
const FORM_CONTEXTS: readonly string[] = [
  TEAM_CONTEXT,
  BLOG_AUTHOR_CONTEXT,
  PREACHER_CONTEXT,
  PODCAST_HOST_CONTEXT,
];

function isKeptRole(role: PersonRoleDto): boolean {
  const editable: readonly string[] = EDITABLE_PERSON_CONTEXTS;
  return editable.includes(role.context) && !FORM_CONTEXTS.includes(role.context);
}

function valuesByLocale(
  locales: readonly string[],
  read: (locale: string) => string | null | undefined,
): Record<string, string> {
  return Object.fromEntries(locales.map((locale) => [locale, read(locale) ?? ""]));
}

function toRoleFormValues(
  role: PersonRoleDto | undefined,
  locales: readonly string[],
): RoleFormValues {
  return {
    enabled: role !== undefined,
    visible: role?.visible ?? true,
    order: String(role?.order ?? NEW_PERSON_ROLE_ORDER),
    titles: valuesByLocale(locales, (locale) => role?.translations[locale]?.title),
    stats: Object.fromEntries(
      locales.map((locale) => [locale, role?.translations[locale]?.stats ?? []]),
    ),
  };
}

/** Form values for a person to edit, or for a blank profile when `person` is `null`. */
export function toPersonFormValues(
  person: PersonProfileDto | null,
  locales: readonly string[],
): PersonFormValues {
  const roleOf = (context: EditablePersonContext) =>
    person?.roles.find((role) => role.context === context);
  return {
    name: person?.name ?? "",
    photo: person?.photo ?? null,
    userId: person?.userId ?? null,
    bios: valuesByLocale(locales, (locale) => person?.translations[locale]?.bio),
    team: toRoleFormValues(roleOf(TEAM_CONTEXT), locales),
    blogAuthor: toRoleFormValues(roleOf(BLOG_AUTHOR_CONTEXT), locales),
    preacher: toRoleFormValues(roleOf(PREACHER_CONTEXT), locales),
    podcastHost: toRoleFormValues(roleOf(PODCAST_HOST_CONTEXT), locales),
    // The API replaces every non-leader role, so the ones without a section must be sent back.
    keptRoles: person?.roles.filter(isKeptRole) ?? [],
  };
}

/** The stats to send: trimmed, and without the rows left entirely blank. */
export function cleanStats(stats: readonly RoleStatFormValues[]): RoleStatFormValues[] {
  return stats
    .map(({ label, value }) => ({ label: label.trim(), value: value.trim() }))
    .filter(({ label, value }) => label !== "" || value !== "");
}

function toRole(
  context: EditablePersonContext,
  values: RoleFormValues,
  locales: readonly string[],
): PersonRoleDto | null {
  // A role switched off is left out, which removes an existing one.
  if (!values.enabled) return null;
  // The title is optional: a role without one is saved with no translations.
  const translations: PersonRoleDto["translations"] = {};
  for (const locale of locales) {
    const title = toNullableText(values.titles[locale] ?? "");
    if (title) translations[locale] = { title, stats: cleanStats(values.stats[locale] ?? []) };
  }
  return { context, visible: values.visible, order: Number(values.order), translations };
}

/** The full body the API replaces the profile with: every editable role the form still has. */
export function toUpsertPersonBody(
  values: PersonFormValues,
  locales: readonly string[],
): UpsertPersonProfileBody {
  const editedRoles = [
    toRole(TEAM_CONTEXT, values.team, locales),
    toRole(BLOG_AUTHOR_CONTEXT, values.blogAuthor, locales),
    toRole(PREACHER_CONTEXT, values.preacher, locales),
    toRole(PODCAST_HOST_CONTEXT, values.podcastHost, locales),
  ].filter((role): role is PersonRoleDto => role !== null);
  return {
    name: values.name.trim(),
    photoId: values.photo?.id ?? null,
    userId: values.userId,
    translations: Object.fromEntries(
      locales.map((locale) => [locale, { bio: toNullableText(values.bios[locale] ?? "") }]),
    ),
    roles: [...editedRoles, ...values.keptRoles],
  };
}
