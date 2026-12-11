import {
  CHALLENGE_RELEASE_DEFAULT_HOUR,
  CHALLENGE_REMINDER_DEFAULT_HOUR,
  CHALLENGE_YEAR_MAX,
  CHALLENGE_YEAR_MIN,
  type ChallengeEditionDto,
  type CreateChallengeEditionBody,
} from "@ancla/contracts";
import {
  emptyPassage,
  isPassageAccepted,
  passageFromStored,
  toPassageInput,
} from "@/components/content/passage-row";
import type {
  EditionFormErrors,
  EditionFormValues,
  EditionTranslationValues,
  ReadingValues,
} from "../../types";

const EMPTY_TRANSLATION: EditionTranslationValues = {
  title: "",
  subtitle: "",
  description: "",
  seoDescription: "",
  badgeName: "",
};

let nextReadingKey = 0;

export function emptyReading(): ReadingValues {
  nextReadingKey += 1;
  return { key: `reading-${nextReadingKey}`, passage: emptyPassage(), startsOn: "", endsOn: "" };
}

/** The form of a new edition (`null`) or of an existing one, with every language present. */
export function toEditionFormValues(
  edition: ChallengeEditionDto | null,
  locales: readonly string[],
): EditionFormValues {
  const year = new Date().getFullYear() + 1;
  return {
    year: String(edition?.year ?? year),
    startsOn: edition?.startsOn ?? "",
    endsOn: edition?.endsOn ?? "",
    coverMediaId: edition?.coverMediaId ?? "",
    coverName: edition?.coverMediaId ? "Portada actual" : "",
    coverAlt: edition?.coverAlt ?? "",
    badgeMediaId: edition?.badgeMediaId ?? "",
    badgeFileName: edition?.badgeMediaId ? "Insignia actual" : "",
    reminderDefaultHour: edition?.reminderDefaultHour ?? CHALLENGE_REMINDER_DEFAULT_HOUR,
    releaseMode: edition?.releaseMode ?? "DAILY",
    releaseHour: edition?.releaseHour ?? CHALLENGE_RELEASE_DEFAULT_HOUR,
    translations: Object.fromEntries(
      locales.map((locale) => {
        const stored = edition?.translations[locale];
        return [
          locale,
          {
            title: stored?.title ?? "",
            subtitle: stored?.subtitle ?? "",
            description: stored?.description ?? "",
            seoDescription: stored?.seoDescription ?? "",
            badgeName: stored?.badgeName ?? "",
          },
        ];
      }),
    ),
    readings: (edition?.readings ?? []).map((reading) => ({
      ...emptyReading(),
      passage: passageFromStored(reading.passage),
      startsOn: reading.startsOn,
      endsOn: reading.endsOn,
    })),
  };
}

/** Spanish messages for the fields the user must fix; empty when the edition can be saved. */
export function validateEditionForm(
  values: EditionFormValues,
  defaultLocale: string,
): EditionFormErrors {
  const errors: EditionFormErrors = {};
  const year = Number(values.year);
  if (!Number.isInteger(year) || year < CHALLENGE_YEAR_MIN || year > CHALLENGE_YEAR_MAX) {
    errors.year = `Indica un año entre ${CHALLENGE_YEAR_MIN} y ${CHALLENGE_YEAR_MAX}.`;
  }
  if (values.startsOn === "") errors.startsOn = "Indica cuándo empieza.";
  if (values.endsOn === "") errors.endsOn = "Indica cuándo termina.";
  else if (values.startsOn !== "" && values.endsOn < values.startsOn) {
    errors.endsOn = "No puede terminar antes de empezar.";
  }
  if ((values.translations[defaultLocale]?.title ?? "").trim() === "") {
    errors.title = "El título es obligatorio en el idioma principal.";
  }
  const badReading = values.readings.some(
    (reading) =>
      !isPassageAccepted(reading.passage) ||
      reading.startsOn === "" ||
      reading.endsOn === "" ||
      reading.endsOn < reading.startsOn ||
      reading.startsOn < values.startsOn ||
      reading.endsOn > values.endsOn,
  );
  if (badReading) {
    errors.readings = "Cada lectura necesita un pasaje válido y días dentro de la edición.";
  }
  return errors;
}

const trimmedOrNull = (value: string): string | null => (value.trim() === "" ? null : value.trim());

/** The body the API takes; languages without a title are left out (they fall back). */
export function toEditionBody(values: EditionFormValues): CreateChallengeEditionBody {
  return {
    year: Number(values.year),
    startsOn: values.startsOn,
    endsOn: values.endsOn,
    coverMediaId: values.coverMediaId === "" ? null : values.coverMediaId,
    coverAlt: trimmedOrNull(values.coverAlt),
    badgeMediaId: values.badgeMediaId === "" ? null : values.badgeMediaId,
    reminderDefaultHour: values.reminderDefaultHour,
    releaseMode: values.releaseMode,
    releaseHour: values.releaseHour,
    readings: values.readings.map((reading) => ({
      passage: toPassageInput(
        reading.passage,
      ) as CreateChallengeEditionBody["readings"][number]["passage"],
      startsOn: reading.startsOn,
      endsOn: reading.endsOn,
    })),
    translations: Object.fromEntries(
      Object.entries(values.translations)
        .filter(([, translation]) => translation.title.trim() !== "")
        .map(([locale, translation]) => [
          locale,
          {
            title: translation.title.trim(),
            subtitle: trimmedOrNull(translation.subtitle),
            description: trimmedOrNull(translation.description),
            seoDescription: trimmedOrNull(translation.seoDescription),
            badgeName: trimmedOrNull(translation.badgeName),
          },
        ]),
    ),
  };
}

export { EMPTY_TRANSLATION };
