// Seed figures of the cards that still wait for their module (budgets, notes).
export interface ProjectBudget {
  id: string;
  name: string;
  spent: string;
  total: string;
  percent: number;
}

export const projectBudgets: ProjectBudget[] = [
  { id: "1", name: "Fondo de Construcción", spent: "$U 185.000", total: "$U 500.000", percent: 37 },
  { id: "2", name: "Campamento de Jóvenes", spent: "$U 15.000", total: "$U 75.000", percent: 20 },
  {
    id: "3",
    name: "Materiales escuela dominical",
    spent: "$U 6.500",
    total: "$U 25.000",
    percent: 26,
  },
];

export const treasuryNote =
  "Faltan 3 comprobantes para cerrar noviembre. Alabanza usó el 86 % de su presupuesto anual.";
