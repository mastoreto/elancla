import type { SummaryWidgetKey } from "../../summary";
import {
  grant,
  PERMISSIONS,
  type Permission,
  type PermissionGrant,
  type PermissionScope,
} from "../permissionCatalog";

export const ADMIN_ROLE_KEY = "admin";

/** Admin holds every permission implicitly (no grid rows), so future resources are covered. */
export const ADMIN_ROLE = {
  key: ADMIN_ROLE_KEY,
  name: "Administrador",
  description: "Acceso total a todo el sistema.",
} as const;

export interface SystemRolePreset {
  key: string;
  name: string;
  description: string;
  grants: PermissionGrant[];
  /** Default cards of the summary, see `SUMMARY_WIDGETS`. The fixed ones are not listed. */
  summaryWidgets: SummaryWidgetKey[];
}

/** Every action a resource allows, all with the same scope ("todo"). */
function everyAction(
  actions: Readonly<Record<string, Permission>>,
  scope: PermissionScope,
): PermissionGrant[] {
  return Object.values(actions).map((permission) => grant(permission, scope));
}

const TREASURY = [
  PERMISSIONS.movements,
  PERMISSIONS.requests,
  PERMISSIONS.vouchers,
  PERMISSIONS.budgets,
  PERMISSIONS.projects,
  PERMISSIONS.ministryFinance,
];

/** The setup of the treasury: where the money is, whose it is and how it is classified. */
const TREASURY_SETUP = [
  PERMISSIONS.accounts,
  PERMISSIONS.funds,
  PERMISSIONS.categories,
];

/** Everything the treasury modules of 2.1 let a role read. */
const TREASURY_READS = [...TREASURY, ...TREASURY_SETUP, PERMISSIONS.reports];

const TREASURY_CARDS: SummaryWidgetKey[] = [
  "treasury.balances",
  "treasury.recentMovements",
  "treasury.pendingApprovals",
  "treasury.projectBudgets",
  "treasury.notes",
];

/** The ESRE roles (plus the content editor) the seed creates. All remain editable afterwards. */
export const SYSTEM_ROLE_PRESETS: readonly SystemRolePreset[] = [
  {
    key: "treasurer",
    name: "Tesorero",
    description:
      "Gestiona movimientos, comprobantes, solicitudes y presupuestos.",
    summaryWidgets: TREASURY_CARDS,
    grants: [
      ...[
        PERMISSIONS.requests,
        PERMISSIONS.vouchers,
        PERMISSIONS.budgets,
        PERMISSIONS.projects,
        PERMISSIONS.ministryFinance,
        PERMISSIONS.reports,
        ...TREASURY_SETUP,
      ].flatMap((resource) => everyAction(resource, "all")),
      // The board votes on expenses; the treasurer registers and voids them (D-69).
      grant(PERMISSIONS.movements.view, "all"),
      grant(PERMISSIONS.movements.create, "all"),
      grant(PERMISSIONS.movements.edit, "all"),
      grant(PERMISSIONS.movements.void, "all"),
      grant(PERMISSIONS.periods.close, "all"),
    ],
  },
  {
    key: "auditor",
    name: "Síndico",
    description: "Revisa toda la tesorería y los informes, sin modificar nada.",
    summaryWidgets: TREASURY_CARDS.filter(
      (card) => card !== "treasury.pendingApprovals",
    ),
    grants: [
      ...TREASURY_READS.map((resource) => grant(resource.view, "all")),
      grant(PERMISSIONS.movementConfidentialNotes.view, "all"),
      grant(PERMISSIONS.audit.view, "all"),
      // The Fiscal Commission prints the book and the list of pending documents (D-17, D-69).
      grant(PERMISSIONS.reports.export, "all"),
    ],
  },
  {
    key: "board",
    name: "Directiva",
    description:
      "Supervisa la tesorería, aprueba egresos y solicitudes, reabre meses y cierra el ejercicio.",
    summaryWidgets: TREASURY_CARDS,
    grants: [
      ...TREASURY_READS.map((resource) => grant(resource.view, "all")),
      grant(PERMISSIONS.projects.create, "all"),
      grant(PERMISSIONS.projects.edit, "all"),
      grant(PERMISSIONS.requests.approve, "all"),
      // D-69: the board votes on expenses, reopens closed months and closes the year.
      grant(PERMISSIONS.movements.approve, "all"),
      grant(PERMISSIONS.periods.reopen, "all"),
      grant(PERMISSIONS.periods.closeYear, "all"),
    ],
  },
  {
    key: "pastoral",
    name: "Pastoral",
    description:
      "Acompaña a los ministerios y consulta solicitudes e informes.",
    summaryWidgets: [],
    grants: [
      grant(PERMISSIONS.ministryProfile.view, "all"),
      grant(PERMISSIONS.requests.view, "all"),
      grant(PERMISSIONS.reports.view, "all"),
    ],
  },
  {
    key: "leader",
    name: "Líder",
    description: "Pide fondos y consulta el presupuesto de su ministerio.",
    summaryWidgets: [],
    grants: [
      grant(PERMISSIONS.requests.view, "ministry"),
      grant(PERMISSIONS.requests.create, "ministry"),
      grant(PERMISSIONS.requests.edit, "ministry"),
      grant(PERMISSIONS.budgets.view, "ministry"),
      grant(PERMISSIONS.ministryFinance.view, "ministry"),
      grant(PERMISSIONS.ministryProfile.view, "ministry"),
      grant(PERMISSIONS.ministryProfile.edit, "ministry"),
    ],
  },
  {
    key: "assembly",
    name: "Asamblea",
    description: "Consulta informes y participa de las votaciones.",
    summaryWidgets: [],
    grants: [
      grant(PERMISSIONS.reports.view, "all"),
      grant(PERMISSIONS.voting.view, "all"),
    ],
  },
  {
    key: "office",
    name: "Oficina",
    description: "Carga comprobantes y consulta movimientos.",
    summaryWidgets: ["treasury.recentMovements"],
    grants: [
      grant(PERMISSIONS.vouchers.view, "all"),
      grant(PERMISSIONS.vouchers.create, "all"),
      grant(PERMISSIONS.movements.view, "all"),
    ],
  },
  {
    key: "content-editor",
    name: "Editor de contenido",
    description: "Edita el sitio público y los perfiles de ministerio.",
    summaryWidgets: [
      "editorial.inbox",
      "blog.stats",
      "sermons.stats",
      "podcasts.stats",
      "events.upcoming",
      "calendar.pending",
    ],
    grants: [
      ...everyAction(PERMISSIONS.content, "all"),
      ...everyAction(PERMISSIONS.blogPosts, "all"),
      ...everyAction(PERMISSIONS.site, "all"),
      ...everyAction(PERMISSIONS.people, "all"),
      ...everyAction(PERMISSIONS.visit, "all"),
      ...everyAction(PERMISSIONS.pages, "all"),
      ...everyAction(PERMISSIONS.events, "all"),
      ...everyAction(PERMISSIONS.sermons, "all"),
      ...everyAction(PERMISSIONS.podcasts, "all"),
      ...everyAction(PERMISSIONS.announcements, "all"),
      // Publishing devotionals and activating an edition stay with the admin (D-61).
      grant(PERMISSIONS.challenges.view, "all"),
      grant(PERMISSIONS.challenges.create, "all"),
      grant(PERMISSIONS.challenges.edit, "all"),
      grant(PERMISSIONS.challenges.delete, "all"),
      // Sending (`publish`) and erasing subscribers (`delete`) stay with the admin.
      grant(PERMISSIONS.newsletter.view, "all"),
      grant(PERMISSIONS.newsletter.create, "all"),
      grant(PERMISSIONS.newsletter.edit, "all"),
      grant(PERMISSIONS.calendarInternal.view, "all"),
      grant(PERMISSIONS.calendarYear.publish, "all"),
      grant(PERMISSIONS.ministryProfile.view, "all"),
      grant(PERMISSIONS.ministryProfile.edit, "all"),
      grant(PERMISSIONS.ministryProfile.publish, "all"),
    ],
  },
];
