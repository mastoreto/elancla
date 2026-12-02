import {
  allowsSummaryWidget,
  SUMMARY_WIDGETS,
  type SummaryAccess,
  type SummaryWidget,
  type SummaryWidgetKey,
} from "@ancla/contracts";

/** The cards the form shows ticked: permitted, and either fixed, chosen or the admin's. */
export function availableSummaryWidgets(
  access: SummaryAccess,
  selected: readonly SummaryWidgetKey[],
): SummaryWidgetKey[] {
  return SUMMARY_WIDGETS.filter((widget: SummaryWidget) => {
    const chosen =
      widget.fixed || access.isAdmin || (selected as readonly string[]).includes(widget.key);
    return chosen && allowsSummaryWidget(widget, access);
  }).map((widget) => widget.key);
}

/** What gets saved: the ticked cards a role can actually switch off. */
export function toStoredSummaryWidgets(
  access: SummaryAccess,
  selected: readonly SummaryWidgetKey[],
): SummaryWidgetKey[] {
  const fixed = new Set<string>(
    SUMMARY_WIDGETS.filter((widget: SummaryWidget) => widget.fixed).map((widget) => widget.key),
  );
  return availableSummaryWidgets(access, selected).filter((key) => !fixed.has(key));
}
