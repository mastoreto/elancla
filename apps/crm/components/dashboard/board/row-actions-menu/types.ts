import type { ComponentType, ReactNode } from "react";

/** What choosing an action asks before it runs; the dialog is the board's confirm dialog. */
export interface RowActionConfirmation {
  title: string;
  description: ReactNode;
  /** Defaults to the action's label. */
  confirmLabel?: string;
  /** Icon of the header bubble. */
  icon?: ReactNode;
  /** Icon of the confirm button; the dialog shows a trash can without it. */
  confirmIcon?: ReactNode;
}

/** An item of a row's ⋯ menu: it navigates (`href`) or runs (`onSelect`). */
export interface RowAction {
  id: string;
  label: string;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  href?: string;
  onSelect?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  /** Asks first; `onSelect` runs only after the person confirms. */
  confirm?: RowActionConfirmation;
  testId?: string;
}
