import type { SiteKind } from "@ancla/contracts";

/** How the CRM names each public site (D-60). */
export const SITE_KIND_LABELS: Record<SiteKind, string> = {
  main: "Sitio principal",
  challenge: "Desafío de verano",
};

/** The variable each site reads its key from. */
export const SITE_KIND_KEY_VARIABLES: Record<SiteKind, string> = {
  main: "SITE_API_KEY",
  challenge: "CHALLENGE_SITE_API_KEY",
};
