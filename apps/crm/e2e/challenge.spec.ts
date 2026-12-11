import type { Page } from "@playwright/test";
import { DESAFIO_URL, E2E_USERS, expect, login, pickDateRange, test, WEB_URL } from "./support";

const CHALLENGES_ROUTE = "/el-ancla/challenges";
const TEST_TIMEOUT_MS = 120_000;
/** The sites cache the settings for a moment (SITE_CONFIG_TTL_MS). */
const SITE_POLL_TIMEOUT_MS = 20_000;
/** Every name carries the run id, so reruns never collide. */
const RUN_ID = Date.now().toString(36);
// A past year no seed or real edition uses, different on each run: with the default daily
// release the first day is already out because the edition started long ago.
const YEAR = String(2011 + (Date.now() % 15));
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
  await pickDateRange(
    page,
    page.locator("#challenge-edition-dates"),
    `${YEAR}-01-13`,
    `${YEAR}-01-23`,
  );
  await page.getByRole("tab", { name: "Textos" }).click();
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

test("the challenge site shows the published devotional, then 'coming soon' without an edition", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await expect(async () => {
    await page.goto(DESAFIO_URL);
    await expect(
      page.getByTestId("challenge-devotional").filter({ hasText: DEVOTIONAL_TITLE }),
    ).toBeVisible();
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
  await page
    .getByTestId("challenge-devotional")
    .filter({ hasText: DEVOTIONAL_TITLE })
    .getByRole("link")
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEVOTIONAL_TITLE);
  await expect(page.getByText(AUTHOR_NAME).first()).toBeVisible();

  await login(page, E2E_USERS.admin);
  await page.goto("/el-ancla/settings?tab=website");
  await page.locator("#challenge-site-url").fill(DESAFIO_URL);
  await page.getByRole("button", { name: "Guardar dirección" }).click();
  await expect(page.getByText("Dirección del desafío guardada")).toBeVisible();
  // The main site links to the challenge while the edition is active.
  await expect(async () => {
    await page.goto(WEB_URL);
    await expect(page.getByTestId("home-challenge")).toContainText(EDITION_TITLE);
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
  await expect(page.getByTestId("home-challenge").getByRole("link")).toHaveAttribute(
    "href",
    `${DESAFIO_URL}/`,
  );

  await page.goto(CHALLENGES_ROUTE);
  await page.getByTestId("challenge-edition-chip").filter({ hasText: EDITION_TITLE }).click();
  await page.getByTestId("challenge-edition-activate").click();
  await page.getByRole("button", { name: "Desactivar", exact: true }).click();
  await expect(page.getByText("El sitio quedó sin edición activa")).toBeVisible();
  await expect(async () => {
    await page.goto(DESAFIO_URL);
    await expect(page.getByTestId("challenge-coming-soon")).toBeVisible();
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
  await expect(async () => {
    await page.goto(WEB_URL);
    await expect(page.getByTestId("home-challenge")).toHaveCount(0);
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
});

test("an editor without `publish` cannot activate an edition", async ({ page }) => {
  await login(page, E2E_USERS.editor);
  await page.goto(CHALLENGES_ROUTE);
  await expect(page.getByTestId("challenge-edition-activate")).toHaveCount(0);
});
