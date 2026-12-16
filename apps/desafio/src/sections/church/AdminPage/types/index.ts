import type { AdminContextDto } from '@ancla/contracts';

/** The texts of the admin screen, as the page hands them to its scripts. */
export interface AdminMessages {
  loadError: string;
  genericError: string;
  allChurches: string;
  rankingEmpty: string;
  rankingLine: string;
  rankingDays: string;
  rankingNoDays: string;
  dayShort: string;
  pointsShort: string;
  penaltiesEmpty: string;
  penaltyLine: string;
  penaltyFlag: string;
  forgive: string;
  forgiven: string;
  forgiveDone: string;
  fairPlayEnabled: string;
  fairPlayHelp: string;
  fairPlayMessage: string;
  fairPlayPlaceholder: string;
  save: string;
  saved: string;
  teamEmpty: string;
  teamRoleChallenge: string;
  teamRoleChurch: string;
  addAdminLabel: string;
  addAdminHelp: string;
  addAdminChurch: string;
  addAdminAll: string;
  add: string;
  added: string;
  addNotFound: string;
  addNotMember: string;
  remove: string;
  removed: string;
  flagReasons: Record<string, string>;
  languageNames: Record<string, string>;
}

export interface PanelContext {
  messages: AdminMessages;
  locale: string;
  /** The church chosen in the selector; `undefined` = every church of the administrator. */
  churchId: string | undefined;
  admin: AdminContextDto;
  /** Says something short and positive (or an error) under the panel. */
  notify: (text: string, isError?: boolean) => void;
}
