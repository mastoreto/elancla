import type { EditionFormErrors } from "../../types";

export const EDITION_FORM_TABS = [
  { value: "general", label: "General" },
  { value: "textos", label: "Textos" },
  { value: "plan", label: "Plan de lectura" },
  { value: "insignia", label: "Insignia y recordatorio" },
  { value: "preguntas", label: "Preguntas" },
] as const;

export type EditionFormTab = (typeof EDITION_FORM_TABS)[number]["value"];

const TAB_OF_FIELD = {
  year: "general",
  startsOn: "general",
  endsOn: "general",
  title: "textos",
  readings: "plan",
} satisfies Record<keyof EditionFormErrors, EditionFormTab>;

/** The tabs that hold at least one of the given errors, in tab order. */
export function invalidEditionTabs(errors: EditionFormErrors): EditionFormTab[] {
  const invalid = new Set<EditionFormTab>(
    (Object.keys(errors) as (keyof EditionFormErrors)[]).map((field) => TAB_OF_FIELD[field]),
  );
  return EDITION_FORM_TABS.map((tab) => tab.value).filter((tab) => invalid.has(tab));
}
