"use client";

import type * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const boardFormSheetDashboardPage = {
  content: cn("w-full gap-0 overflow-y-auto sm:max-w-lg"),
  body: cn("px-4 pb-6"),
};

interface BoardFormSheetProps {
  open: boolean;
  /** Called when the sheet is dismissed (close button, overlay or Escape). */
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}

/**
 * Side panel that holds a create/edit form, so editing an item never reflows the list behind it.
 * The form inside closes it the same way it finishes: through its own `onDone`.
 */
export function BoardFormSheet({
  open,
  onClose,
  title,
  description,
  children,
}: BoardFormSheetProps) {
  return (
    <Sheet
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      open={open}
    >
      <SheetContent className={boardFormSheetDashboardPage.content}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description ? <SheetDescription>{description}</SheetDescription> : null}
        </SheetHeader>
        <div className={boardFormSheetDashboardPage.body}>{children}</div>
      </SheetContent>
    </Sheet>
  );
}
