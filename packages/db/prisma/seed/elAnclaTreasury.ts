// Seed data of the treasury (phase 2.1): the banks of Uruguay and the usual categories of a church.

/** Suggested banks of the church's country (D-51); a church adds its own from the CRM. */
export const URUGUAY_BANKS = [
  "BROU",
  "Santander",
  "Itaú",
  "BBVA",
  "Scotiabank",
  "HSBC",
  "Banco Hipotecario",
  "Bandes",
  "Heritage",
  "Citibank",
] as const;

/** A flat list (D-44), in the order the selectors show it. */
export const EL_ANCLA_INCOME_CATEGORIES = [
  "Diezmos",
  "Ofrendas",
  "Ofrendas designadas",
  "Donaciones",
  "Actividades",
  "Otros ingresos",
] as const;

export const EL_ANCLA_EXPENSE_CATEGORIES = [
  "Alquiler",
  "Servicios (UTE, OSE, Antel)",
  "Mantenimiento",
  "Ministerios",
  "Misiones",
  "Ayuda social",
  "Honorarios",
  "Aportes BPS",
  "Gastos bancarios",
  "Equipamiento",
  "Impuestos y tasas",
  "Otros egresos",
] as const;

/** Name of the fund that receives every movement without a fund of its own (D-69). */
export const GENERAL_FUND_NAME = "Fondo general";
