export const CHALLENGE_TABS = [
  "lecturas",
  "participantes",
  "estadisticas",
  "configuracion",
] as const;
export type ChallengeTab = (typeof CHALLENGE_TABS)[number];

const DEFAULT_TAB: ChallengeTab = "lecturas";

/** The tab in the `?tab=` of the URL; an unknown one shows the readings. */
export function parseChallengeTab(value: string | undefined): ChallengeTab {
  return (CHALLENGE_TABS as readonly string[]).includes(value ?? "")
    ? (value as ChallengeTab)
    : DEFAULT_TAB;
}

/** The address of a tab of an edition. */
export function challengeTabQuery(editionId: string, tab: ChallengeTab): string {
  return tab === DEFAULT_TAB ? `?edition=${editionId}` : `?edition=${editionId}&tab=${tab}`;
}
