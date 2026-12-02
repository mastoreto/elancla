import { cn } from "@/lib/utils";

const optionChecklistSettingsPage = {
  fieldset: cn("flex min-w-0 flex-col gap-2"),
  legend: cn("text-[13px] font-bold text-foreground"),
  list: cn("flex flex-col gap-1 rounded-[18px] bg-secondary p-2"),
  scroll: cn("max-h-44 overflow-y-auto"),
  option: cn(
    "flex cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2 text-sm hover:bg-card",
    "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
  ),
  input: cn("mt-0.5 size-4 shrink-0 accent-primary"),
  text: cn("flex min-w-0 flex-col"),
  hint: cn("text-xs text-[var(--tinta-apagada)]"),
  empty: cn("px-2.5 py-2 text-[13px] text-[var(--tinta-apagada)]"),
  error: cn("text-xs font-semibold text-primary"),
};

export interface ChecklistOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

interface OptionChecklistProps {
  legend: string;
  options: readonly ChecklistOption[];
  selected: readonly string[];
  onChange: (selected: string[]) => void;
  emptyText: string;
  disabled?: boolean;
  error?: string;
  /** Show every option instead of scrolling a short list. */
  expanded?: boolean;
}

/** A labelled group of checkboxes that edits a list of ids (roles, ministries or summary cards). */
export function OptionChecklist({
  legend,
  options,
  selected,
  onChange,
  emptyText,
  disabled,
  error,
  expanded,
}: OptionChecklistProps) {
  const toggle = (value: string, checked: boolean) =>
    onChange(checked ? [...selected, value] : selected.filter((item) => item !== value));

  return (
    <fieldset className={optionChecklistSettingsPage.fieldset}>
      <legend className={optionChecklistSettingsPage.legend}>{legend}</legend>
      <div
        className={cn(
          optionChecklistSettingsPage.list,
          !expanded && optionChecklistSettingsPage.scroll,
        )}
      >
        {options.length === 0 ? (
          <p className={optionChecklistSettingsPage.empty}>{emptyText}</p>
        ) : null}
        {options.map((option) => (
          <label className={optionChecklistSettingsPage.option} key={option.value}>
            <input
              checked={selected.includes(option.value)}
              className={optionChecklistSettingsPage.input}
              disabled={disabled || option.disabled}
              onChange={(event) => toggle(option.value, event.target.checked)}
              type="checkbox"
            />
            <span className={optionChecklistSettingsPage.text}>
              <span>{option.label}</span>
              {option.hint ? (
                <span className={optionChecklistSettingsPage.hint}>{option.hint}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
      {error ? <span className={optionChecklistSettingsPage.error}>{error}</span> : null}
    </fieldset>
  );
}
