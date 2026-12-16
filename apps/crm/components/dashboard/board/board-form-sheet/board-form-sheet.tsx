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
  content: cn("w-full gap-0 overflow-y-auto"),
  width: {
    default: cn("sm:max-w-lg"),
    wide: cn("sm:max-w-2xl"),
  } satisfies Record<BoardFormSheetWidth, string>,
  body: cn("px-4 pb-6"),
};

type BoardFormSheetWidth = "default" | "wide";

interface BoardFormSheetProps {
  open: boolean;
  /** Called when the sheet is dismissed (close button, overlay or Escape). */
  onClose: () => void;
  title: string;
  description?: string;
  /** `wide` for long forms (a movement); the default fits the short ones. */
  width?: BoardFormSheetWidth;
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
  width = "default",
  children,
}: BoardFormSheetProps) {
  return (
    <Sheet
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      open={open}
    >
      <SheetContent
        className={cn(
          boardFormSheetDashboardPage.content,
          boardFormSheetDashboardPage.width[width],
        )}
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description ? <SheetDescription>{description}</SheetDescription> : null}
        </SheetHeader>
        <div className={boardFormSheetDashboardPage.body}>{children}</div>
      </SheetContent>
    </Sheet>
  );
}
