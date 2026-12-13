import type { Locator, Page } from "@playwright/test";
import { pickDateRange } from "./datePicker";
import { expect } from "./test";

const EDITIONS_ROUTE = "/el-ancla/challenges/editions";
// 2000–2010: challenge.spec takes 2011–2100. Local reruns keep their editions, so a spec tries the
// next free year (CI starts from an empty database).
const FIRST_YEAR = 2000;
const YEARS = 11;
const YEAR_TAKEN = "Ya hay una edición para ese año.";

export function editionRow(page: Page, title: string): Locator {
  return page.getByTestId("challenge-edition-row").filter({ hasText: title });
}

/** Picks an action of the edition's ⋯ menu; the confirmation dialog (if any) is left open. */
export async function chooseEditionAction(
  page: Page,
  title: string,
  testId: string,
): Promise<void> {
  await editionRow(page, title).getByTestId("challenge-edition-actions").click();
  await page.getByTestId(testId).click();
}

/**
 * Creates an edition titled `title` that releases everything at the start (long past, so its
 * content is out once published), in the first free year of 2000–2010 from a random one.
 */
export async function createEditionInFreeYear(page: Page, title: string): Promise<void> {
  const start = Date.now() % YEARS;
  await page.goto(EDITIONS_ROUTE);
  await page.getByTestId("challenge-edition-new").click();
  await page
    .getByRole("group", { name: "Liberación del contenido" })
    .getByRole("button", { name: "Todos al inicio" })
    .click();
  await page.getByRole("tab", { name: "Textos" }).click();
  await page.locator("#challenge-edition-title-es").fill(title);
  await page.getByRole("tab", { name: "General" }).click();
  for (let attempt = 0; attempt < YEARS; attempt++) {
    const year = String(FIRST_YEAR + ((start + attempt) % YEARS));
    await page.locator("#challenge-edition-year").fill(year);
    await pickDateRange(
      page,
      page.locator("#challenge-edition-dates"),
      `${year}-01-04`,
      `${year}-02-28`,
    );
    await page.getByTestId("challenge-edition-save").click();
    const saved = page.getByText("Edición guardada");
    const taken = page.getByText(YEAR_TAKEN);
    await expect(saved.or(taken).first()).toBeVisible();
    if (await saved.isVisible()) {
      await expect(editionRow(page, title)).toBeVisible();
      return;
    }
    await taken.first().waitFor({ state: "hidden" });
  }
  throw new Error("Every e2e year already has an edition: reset the test database.");
}

/** Makes the edition of the list the one the challenge site shows. */
export async function activateEdition(page: Page, title: string): Promise<void> {
  await chooseEditionAction(page, title, "challenge-edition-activate");
  await page.getByRole("dialog").getByRole("button", { name: "Activar", exact: true }).click();
  await expect(page.getByText("Edición activada en el sitio")).toBeVisible();
  await expect(editionRow(page, title).getByTestId("challenge-edition-status")).toHaveText(
    "Activa",
  );
}

/** Pauses the active edition so the specs after it start with no edition on the site. */
export async function pauseEdition(page: Page, title: string): Promise<void> {
  await chooseEditionAction(page, title, "challenge-edition-pause");
  await page.getByRole("dialog").getByRole("button", { name: "Pausar", exact: true }).click();
  await expect(page.getByText("El sitio quedó sin edición activa")).toBeVisible();
}
