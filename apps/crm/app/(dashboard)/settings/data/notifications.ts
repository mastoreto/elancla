import type { NotificationSettings } from "../types";

export const settingsNotifications: NotificationSettings = {
  rules: [
    {
      id: "pending-requests",
      title: "Solicitudes por aprobar",
      description: "Avisa cuando una solicitud supera el umbral de aprobación configurado.",
      inApp: true,
      email: true,
    },
    {
      id: "period-close",
      title: "Cierre de período",
      description: "Resume cuentas pendientes de conciliación al cierre del día.",
      inApp: true,
      email: false,
    },
    {
      id: "voucher-notes",
      title: "Observaciones de comprobantes",
      description: "Comunica observaciones abiertas sobre justificativos sin respaldo fiscal.",
      inApp: false,
      email: true,
    },
    {
      id: "budget-alert",
      title: "Presupuesto casi agotado",
      description: "Avisa cuando un ministerio supera el 85 % de su presupuesto.",
      inApp: true,
      email: true,
    },
    {
      id: "monthly-report",
      title: "Informe mensual",
      description: "Se envía el primer día de cada mes a tesorería y administración.",
      inApp: false,
      email: true,
    },
  ],
  threshold: "10.000",
  thresholdCurrency: "UYU",
  dailySummary: true,
  summaryHour: "18:00",
};

export const SUMMARY_HOURS = ["08:00", "12:00", "18:00", "20:00"] as const;
