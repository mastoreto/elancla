import type { Page } from "@playwright/test";
import { E2E_USERS, expect, login, test } from "./support";

const CHALLENGES_ROUTE = "/el-ancla/challenges";
const TEST_TIMEOUT_MS = 120_000;
/** Every name carries the run id, so reruns never collide. */
const RUN_ID = Date.now().toString(36);
// A year no seed or real edition uses, different on each run.
const YEAR = String(2100 - (Date.now() % 90));
const EDITION_TITLE = `Efesios e2e ${RUN_ID}`;
const DEVOTIONAL_TITLE = `Devocional e2e ${RUN_ID}`;
const AUTHOR_NAME = `Autora e2e ${RUN_ID}`;

/** A `datetime-local` value one hour ago in the browser's zone: published right away. */
function anHourAgo(): string {
  const date = new Date(Date.now() - 3_600_000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function createEdition(page: Page): Promise<void> {
  await page.goto(CHALLENGES_ROUTE);
  await page.getByTestId("challenge-edition-new").click();
  await page.locator("#challenge-edition-year").fill(YEAR);
  await page.locator("#challenge-edition-starts").fill(`${YEAR}-01-13`);
  await page.locator("#challenge-edition-ends").fill(`${YEAR}-01-23`);
  await page.locator("#challenge-edition-title-es").fill(EDITION_TITLE);
  await page.getByTestId("challenge-edition-save").click();
  await expect(page.getByText("Edición guardada")).toBeVisible();
  await expect(
    page.getByTestId("challenge-edition-chip").filter({ hasText: EDITION_TITLE }),
  ).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test("an admin creates an edition, activates it and publishes a devotional", async ({ page }) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  await createEdition(page);

  await page.getByTestId("challenge-edition-activate").click();
  await page.getByRole("button", { name: "Activar", exact: true }).click();
  await expect(page.getByText("Edición activada en el sitio")).toBeVisible();
  await expect(
    page.getByTestId("challenge-edition-chip").filter({ hasText: EDITION_TITLE }),
  ).toContainText("Activa");

  await page.getByTestId("challenge-devotional-new").click();
  await page.locator("#new-devotional-title").fill(DEVOTIONAL_TITLE);
  await page.getByRole("button", { name: "Crear devocional" }).click();
  await expect(page).toHaveURL(new RegExp(`${CHALLENGES_ROUTE}/devotionals/[0-9a-f-]{36}$`));
  await expect(page.getByTestId("devotional-title")).toHaveValue(DEVOTIONAL_TITLE);

  await page.getByRole("button", { name: "Nuevo autor" }).click();
  await page.locator("#new-author-name").fill(AUTHOR_NAME);
  await page.locator("#new-author-title").fill("Maestra");
  await page.getByRole("button", { name: "Crear autor" }).click();
  await expect(page.getByText("Autor creado")).toBeVisible();

  await page.getByTestId("devotional-body").locator("[contenteditable=true]").fill("Gracia");
  await page.locator("#devotional-publish-at").fill(anHourAgo());
  await page.getByRole("combobox", { name: "Libro" }).click();
  await page.getByRole("option", { name: "Efesios" }).click();
  await page.getByTestId("sermon-passage-chapter").fill("1");
  await page.getByTestId("devotional-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();

  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText(/publicad/i).first()).toBeVisible();

  await page.goto(CHALLENGES_ROUTE);
  await expect(
    page.getByTestId("challenge-devotional-row").filter({ hasText: DEVOTIONAL_TITLE }),
  ).toContainText(AUTHOR_NAME);
});

test("an editor without `publish` cannot activate an edition", async ({ page }) => {
  await login(page, E2E_USERS.editor);
  await page.goto(CHALLENGES_ROUTE);
  await expect(page.getByTestId("challenge-edition-activate")).toHaveCount(0);
});
