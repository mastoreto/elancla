import type { SummaryWidgetGroup, SummaryWidgetKey } from "@ancla/contracts";

export const SUMMARY_WIDGET_GROUP_LABELS: Record<SummaryWidgetGroup, string> = {
  treasury: "Tesorería de la iglesia",
  content: "Contenido y agenda",
  mine: "Lo propio",
};

export const SUMMARY_WIDGET_INFO: Record<SummaryWidgetKey, { label: string; hint: string }> = {
  "treasury.balances": { label: "Saldos", hint: "Caja, banco, ingresos y flujo del mes" },
  "treasury.recentMovements": { label: "Últimos movimientos", hint: "Tabla de ingresos y egresos" },
  "treasury.pendingApprovals": { label: "Por aprobar", hint: "Solicitudes de fondos pendientes" },
  "treasury.projectBudgets": { label: "Presupuestos de proyectos", hint: "Gastado de cada uno" },
  "treasury.notes": { label: "Nota de tesorería", hint: "Comentario del mes" },
  "my.requests": { label: "Mis solicitudes", hint: "Quien puede pedir fondos las ve siempre" },
  "my.budgetMovements": {
    label: "Movimientos de mis presupuestos",
    hint: "Quien tiene presupuesto y ministerio los ve siempre",
  },
  "editorial.inbox": {
    label: "Revisiones pendientes",
    hint: "Por revisar y devueltas con cambios",
  },
  "blog.stats": { label: "Blog", hint: "Entradas publicadas, borradores y en revisión" },
  "sermons.stats": { label: "Prédicas", hint: "Publicadas, borradores y en revisión" },
  "podcasts.stats": { label: "Podcast", hint: "Episodios publicados, borradores y en revisión" },
  "events.upcoming": { label: "Próximos eventos", hint: "Lo que viene en la agenda" },
  "calendar.pending": {
    label: "Calendario pendiente",
    hint: "Qué falta preparar del año que viene",
  },
};
