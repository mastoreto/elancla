import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  ANNOUNCEMENT_BUTTON_LABEL_MAX_LENGTH,
  ANNOUNCEMENT_PRIORITY_MAX,
  ANNOUNCEMENT_PRIORITY_MIN,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
  announcementLinkUrl,
  announcementSnapshot,
} from "@ancla/contracts";
import type {
  AnnouncementFormErrors,
  AnnouncementFormValues,
  AnnouncementGeneralField,
  AnnouncementTranslationField,
} from "../../types";
import { toAnnouncementSnapshot } from "../announcementFormValues";

const TRANSLATION_MESSAGES: Record<AnnouncementTranslationField, string> = {
  title: `Escribe un título de hasta ${ANNOUNCEMENT_TITLE_MAX_LENGTH} caracteres.`,
  body: `El texto admite hasta ${ANNOUNCEMENT_BODY_MAX_LENGTH} caracteres.`,
  buttonLabel: `La etiqueta del botón admite hasta ${ANNOUNCEMENT_BUTTON_LABEL_MAX_LENGTH} caracteres.`,
};

const GENERAL_MESSAGES: Record<AnnouncementGeneralField, string> = {
  startsAt: "Indica cuándo empieza el aviso.",
  endsAt: "Indica cuándo termina el aviso; debe ser después de que empiece.",
  priority: `La prioridad es un entero entre ${ANNOUNCEMENT_PRIORITY_MIN} y ${ANNOUNCEMENT_PRIORITY_MAX}.`,
  linkUrl: "El botón necesita el enlace y su etiqueta en todos los idiomas, o ninguno de los dos.",
  image: "La imagen no es válida: súbela de nuevo.",
};

const INVALID_LINK_MESSAGE =
  "El enlace debe ser una ruta del sitio (/visitanos) o una URL que empiece con https://.";

/** Where each key of the snapshot reports its problems in the form. */
const GENERAL_FIELD_BY_KEY: Record<string, AnnouncementGeneralField> = {
  startsAt: "startsAt",
  endsAt: "endsAt",
  priority: "priority",
  linkUrl: "linkUrl",
  imageMediaId: "image",
};

function isTranslationField(key: unknown): key is AnnouncementTranslationField {
  return typeof key === "string" && key in TRANSLATION_MESSAGES;
}

function linkMessage(linkUrl: string): string {
  const link = linkUrl.trim();
  return link && !announcementLinkUrl.safeParse(link).success
    ? INVALID_LINK_MESSAGE
    : GENERAL_MESSAGES.linkUrl;
}

/** Field errors for what would be sent; empty when the snapshot is valid. */
export function validateAnnouncementForm(
  values: AnnouncementFormValues,
  defaultLocale: string,
  timeZone: string,
): AnnouncementFormErrors {
  const errors: AnnouncementFormErrors = { translations: {}, general: {} };
  const result = announcementSnapshot.safeParse(
    toAnnouncementSnapshot(values, defaultLocale, timeZone),
  );
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const [root, locale, field] = issue.path;
    if (root === "translations" && typeof locale === "string" && isTranslationField(field)) {
      const current = errors.translations[locale] ?? {};
      errors.translations[locale] = {
        ...current,
        [field]: current[field] ?? TRANSLATION_MESSAGES[field],
      };
      continue;
    }
    const general = typeof root === "string" ? GENERAL_FIELD_BY_KEY[root] : undefined;
    if (!general) continue;
    errors.general[general] ??=
      general === "linkUrl" ? linkMessage(values.linkUrl) : GENERAL_MESSAGES[general];
  }
  return errors;
}

export function hasAnnouncementFormErrors(errors: AnnouncementFormErrors): boolean {
  return (
    Object.keys(errors.general).length > 0 ||
    Object.values(errors.translations).some((fields) => Object.keys(fields).length > 0)
  );
}
