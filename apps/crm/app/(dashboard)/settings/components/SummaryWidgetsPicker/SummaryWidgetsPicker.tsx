import {
  allowsSummaryWidget,
  fromPermission,
  type PermissionGrant,
  SUMMARY_WIDGETS,
  type SummaryWidget,
  type SummaryWidgetGroup,
  type SummaryWidgetKey,
} from "@ancla/contracts";
import { cn } from "@/lib/utils";
import { PERMISSION_ACTION_LABELS, PERMISSION_RESOURCE_INFO } from "../../data/permission-labels";
import { SUMMARY_WIDGET_GROUP_LABELS, SUMMARY_WIDGET_INFO } from "../../data/summary-widget-labels";
import { availableSummaryWidgets } from "../../utils";
import { OptionChecklist } from "../option-checklist";

const summaryWidgetsPickerSettingsPage = {
  header: cn("flex flex-col gap-[3px]"),
  title: cn("text-sm font-bold"),
  hint: cn("text-[13px] text-[var(--tinta-apagada)]"),
  groups: cn("grid grid-cols-1 items-start gap-3.5 md:grid-cols-3"),
};

const GROUPS: SummaryWidgetGroup[] = ["treasury", "content", "mine"];

function describeRequirement(widget: SummaryWidget): string {
  if (!widget.requires) return "";
  const { resource, action } = fromPermission(widget.requires);
  const scope = widget.churchWide ? " (Todos)" : "";
  return `Requiere ${PERMISSION_RESOURCE_INFO[resource].label}: ${PERMISSION_ACTION_LABELS[action]}${scope}`;
}

interface SummaryWidgetsPickerProps {
  grants: readonly PermissionGrant[];
  isAdminRole: boolean;
  selected: readonly SummaryWidgetKey[];
  onChange: (selected: SummaryWidgetKey[]) => void;
  disabled?: boolean;
}

/** Which cards of the summary the role shows. A card without its permission cannot be chosen. */
export function SummaryWidgetsPicker({
  grants,
  isAdminRole,
  selected,
  onChange,
  disabled,
}: SummaryWidgetsPickerProps) {
  const access = { isAdmin: isAdminRole, grants };
  const shown = availableSummaryWidgets(access, selected);

  return (
    <>
      <div className={summaryWidgetsPickerSettingsPage.header}>
        <b className={summaryWidgetsPickerSettingsPage.title}>Tarjetas del resumen</b>
        <span className={summaryWidgetsPickerSettingsPage.hint}>
          Qué ve en el Resumen quien tiene este rol. Marcar una tarjeta no da permisos.
        </span>
      </div>
      <div className={summaryWidgetsPickerSettingsPage.groups}>
        {GROUPS.map((group) => {
          const widgets: SummaryWidget[] = SUMMARY_WIDGETS.filter((item) => item.group === group);
          const keys = widgets.map((widget) => widget.key as SummaryWidgetKey);
          return (
            <OptionChecklist
              disabled={disabled}
              emptyText="No hay tarjetas."
              expanded={true}
              key={group}
              legend={SUMMARY_WIDGET_GROUP_LABELS[group]}
              onChange={(next) =>
                onChange([
                  ...selected.filter((key) => !keys.includes(key)),
                  ...(next as SummaryWidgetKey[]),
                ])
              }
              options={widgets.map((widget) => {
                const key = widget.key as SummaryWidgetKey;
                const allowed = allowsSummaryWidget(widget, access);
                return {
                  value: key,
                  label: SUMMARY_WIDGET_INFO[key].label,
                  hint: allowed ? SUMMARY_WIDGET_INFO[key].hint : describeRequirement(widget),
                  disabled: widget.fixed || !allowed,
                };
              })}
              selected={keys.filter((key) => shown.includes(key))}
            />
          );
        })}
      </div>
    </>
  );
}
