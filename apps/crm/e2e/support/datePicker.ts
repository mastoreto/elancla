import type { Locator, Page } from "@playwright/test";

/**
 * Picks a value in the app's DatePicker the way a person does: opens it, jumps month and
 * year with the caption selects, clicks the day and sets the time. Takes the same formats
 * as the old native inputs: `yyyy-MM-dd`, `yyyy-MM-ddTHH:mm` or `HH:mm`.
 */
export async function pickDate(page: Page, trigger: Locator, value: string): Promise<void> {
  const [datePart = "", timePart = ""] = value.includes("-") ? value.split("T") : ["", value];
  await trigger.click();
  // A panel that just closed stays in the DOM while it animates out: target the open one.
  const panel = page.locator('[data-slot="popover-content"][data-state="open"]');
  if (datePart) {
    const [year, month] = datePart.split("-").map(Number);
    await panel.getByRole("combobox", { name: "Elegir el año" }).selectOption(String(year));
    await panel.getByRole("combobox", { name: "Elegir el mes" }).selectOption(String(month - 1));
    await panel.locator(`[data-day="${datePart}"]:not([data-outside]) button`).click();
  }
  if (timePart) {
    const [hour = "", minute = ""] = timePart.split(":");
    await panel.getByRole("combobox", { name: "Hora" }).selectOption(hour);
    await panel.getByRole("combobox", { name: "Minutos" }).selectOption(minute.slice(0, 2));
    await panel.getByRole("button", { name: "Listo" }).click();
  }
  await panel.waitFor({ state: "detached" });
}

/** Picks a `yyyy-MM-dd` start and end in a range picker; the end must be in the next 2 months. */
export async function pickDateRange(
  page: Page,
  trigger: Locator,
  startsOn: string,
  endsOn: string,
): Promise<void> {
  await trigger.click();
  const panel = page.locator('[data-slot="popover-content"][data-state="open"]');
  const [year, month] = startsOn.split("-").map(Number);
  await panel.getByRole("combobox", { name: "Elegir el año" }).first().selectOption(String(year));
  await panel
    .getByRole("combobox", { name: "Elegir el mes" })
    .first()
    .selectOption(String(month - 1));
  for (const day of [startsOn, endsOn]) {
    await panel.locator(`[data-day="${day}"]:not([data-outside]) button`).click();
  }
  await panel.waitFor({ state: "detached" });
}
