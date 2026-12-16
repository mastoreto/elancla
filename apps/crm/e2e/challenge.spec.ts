import type { Locator, Page } from "@playwright/test";
import {
  DESAFIO_URL,
  E2E_USERS,
  expect,
  fillQuiz,
  login,
  pickDateRange,
  test,
  WEB_URL,
} from "./support";

const CHALLENGES_ROUTE = "/el-ancla/challenges";
const EDITIONS_ROUTE = `${CHALLENGES_ROUTE}/editions`;
const CONTENT_ROUTE = `${CHALLENGES_ROUTE}/content`;
const TEST_TIMEOUT_MS = 120_000;
/** The sites cache the settings for a moment (SITE_CONFIG_TTL_MS). */
const SITE_POLL_TIMEOUT_MS = 20_000;
/** Every name carries the run id, so reruns never collide. */
const RUN_ID = Date.now().toString(36);
// A past year no seed or real edition uses, different on each run: the edition is set to release
// everything at its start, which is long past, so the content is out as soon as it is published.
const YEAR = String(2011 + (Date.now() % 15));
const EDITION_TITLE = `Efesios e2e ${RUN_ID}`;
const DEVOTIONAL_TITLE = `Devocional e2e ${RUN_ID}`;
const QUIZ_TITLE = `Cuestionario e2e ${RUN_ID}`;
const AUTHOR_NAME = `Autora e2e ${RUN_ID}`;
const QUIZ = [
  { prompt: "¿A quién escribió Pablo?", options: ["A los efesios", "A los romanos"], correct: 0 },
  { prompt: "¿Por gracia somos…?", options: ["Perdidos", "Salvos"], correct: 1 },
];

function editionRow(page: Page): Locator {
  return page.getByTestId("challenge-edition-row").filter({ hasText: EDITION_TITLE });
}

/** Picks an action of the edition's ⋯ menu; the confirmation dialog (if any) is left open. */
async function chooseEditionAction(page: Page, testId: string): Promise<void> {
  await editionRow(page).getByTestId("challenge-edition-actions").click();
  await page.getByTestId(testId).click();
}

async function createEdition(page: Page): Promise<void> {
  await page.goto(EDITIONS_ROUTE);
  await page.getByTestId("challenge-edition-new").click();
  await page.locator("#challenge-edition-year").fill(YEAR);
  await pickDateRange(
    page,
    page.locator("#challenge-edition-dates"),
    `${YEAR}-01-13`,
    `${YEAR}-01-23`,
  );
  await page
    .getByRole("group", { name: "Liberación del contenido" })
    .getByRole("button", { name: "Todos al inicio" })
    .click();
  await page.getByRole("tab", { name: "Textos" }).click();
  await page.locator("#challenge-edition-title-es").fill(EDITION_TITLE);
  await page.getByTestId("challenge-edition-save").click();
  await expect(page.getByText("Edición guardada")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${EDITIONS_ROUTE}$`));
  await expect(editionRow(page)).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test("an admin creates an edition, activates it and publishes a devotional", async ({ page }) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  await createEdition(page);

  await chooseEditionAction(page, "challenge-edition-activate");
  await page.getByRole("dialog").getByRole("button", { name: "Activar", exact: true }).click();
  await expect(page.getByText("Edición activada en el sitio")).toBeVisible();
  await expect(editionRow(page).getByTestId("challenge-edition-status")).toHaveText("Activa");

  // The content page opens on the active edition.
  await page.goto(CONTENT_ROUTE);
  await page.getByTestId("challenge-devotional-new").click();
  await page.getByTestId("challenge-devotional-new-article").click();
  await page.locator("#new-devotional-title").fill(DEVOTIONAL_TITLE);
  await page.getByRole("button", { name: "Crear devocional" }).click();
  await expect(page).toHaveURL(new RegExp(`${CONTENT_ROUTE}/[0-9a-f-]{36}$`));
  await expect(page.getByTestId("devotional-title")).toHaveValue(DEVOTIONAL_TITLE);

  await page.getByRole("button", { name: "Nuevo autor" }).click();
  await page.locator("#new-author-name").fill(AUTHOR_NAME);
  await page.locator("#new-author-title").fill("Maestra");
  await page.getByRole("button", { name: "Crear autor" }).click();
  await expect(page.getByText("Autor creado")).toBeVisible();

  await page.getByTestId("devotional-body").locator("[contenteditable=true]").fill("Gracia");
  await page.getByTestId("sermon-passage-text").fill("Efesios 1");
  await page.getByTestId("devotional-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();

  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText(/publicad/i).first()).toBeVisible();

  await page.goto(CONTENT_ROUTE);
  const row = page.getByTestId("challenge-devotional-row").filter({ hasText: DEVOTIONAL_TITLE });
  await expect(row.getByTestId("challenge-devotional-kind")).toHaveText("Artículo");
  await expect(row).toContainText("Publicado");
});

test("an admin adds a stand-alone quiz linked to the article and publishes it", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  // The content page opens on the active edition, the one the previous test created.
  await page.goto(CONTENT_ROUTE);
  await page.getByTestId("challenge-devotional-new").click();
  await page.getByTestId("challenge-devotional-new-quiz").click();
  await page.locator("#new-devotional-title").fill(QUIZ_TITLE);
  await page.getByRole("button", { name: "Crear cuestionario" }).click();
  await expect(page).toHaveURL(new RegExp(`${CONTENT_ROUTE}/[0-9a-f-]{36}$`));
  await expect(page.getByTestId("devotional-title")).toHaveValue(QUIZ_TITLE);

  // A quiz has no body: its questions are the content of the day.
  await expect(page.getByTestId("devotional-body")).toHaveCount(0);
  await fillQuiz(page, QUIZ);
  await expect(page.getByTestId("devotional-release-at")).toContainText("Se libera el");

  await page.getByRole("combobox", { name: "Autor", exact: true }).click();
  await page.getByRole("option", { name: AUTHOR_NAME }).click();
  await page.getByTestId("sermon-passage-text").fill("Efesios 2");
  await page.getByRole("combobox", { name: "Vinculado al artículo" }).click();
  await page.getByRole("option", { name: new RegExp(DEVOTIONAL_TITLE) }).click();
  await page.getByTestId("devotional-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();

  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText(/publicad/i).first()).toBeVisible();

  await page.goto(CONTENT_ROUTE);
  const row = page.getByTestId("challenge-devotional-row").filter({ hasText: QUIZ_TITLE });
  await expect(row.getByTestId("challenge-devotional-kind")).toHaveText("Cuestionario");
  await expect(row).toContainText("Publicado");
});

test("the challenge site shows the published devotional, then the paused edition read-only", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  // The readings index lists every day of the edition.
  await expect(async () => {
    await page.goto(`${DESAFIO_URL}/lecturas`);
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
  await page.goto("/el-ancla/challenges/settings");
  await page.locator("#challenge-site-url").fill(DESAFIO_URL);
  await page.getByRole("button", { name: "Guardar dirección" }).click();
  await expect(page.getByText("Dirección del desafío guardada")).toBeVisible();
  // The address also tells where Google sign-in returns (D-68).
  await expect(page.getByTestId("challenge-google-callback")).toHaveText(
    `${DESAFIO_URL}/api/challenge/google/callback`,
  );
  // The church's guide for the AI questions lives on the same page.
  await page.locator("#challenge-question-guide").fill("Preguntá por personajes y lugares.");
  await page.getByRole("button", { name: "Guardar guía" }).click();
  await expect(page.getByText("Guía guardada: la próxima generación ya la usa")).toBeVisible();
  // The main site links to the challenge while the edition is active.
  await expect(async () => {
    await page.goto(WEB_URL);
    await expect(page.getByTestId("home-challenge")).toContainText(EDITION_TITLE);
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
  await expect(page.getByTestId("home-challenge").getByRole("link")).toHaveAttribute(
    "href",
    `${DESAFIO_URL}/`,
  );

  await page.goto(EDITIONS_ROUTE);
  await chooseEditionAction(page, "challenge-edition-pause");
  await page.getByRole("dialog").getByRole("button", { name: "Pausar", exact: true }).click();
  await expect(page.getByText("El sitio quedó sin edición activa")).toBeVisible();
  await expect(async () => {
    // Between editions the site shows the last one that ran, archived.
    await page.goto(DESAFIO_URL);
    await expect(page.getByTestId("today-archived")).toBeVisible();
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
  await expect(async () => {
    await page.goto(WEB_URL);
    await expect(page.getByTestId("home-challenge")).toHaveCount(0);
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
});

test("an editor without `publish` cannot activate an edition", async ({ page }) => {
  await login(page, E2E_USERS.editor);
  await page.goto(EDITIONS_ROUTE);
  await editionRow(page).getByTestId("challenge-edition-actions").click();
  // The menu is open: the editor can look at the edition and edit it, but not publish it.
  await expect(page.getByTestId("challenge-edition-edit")).toBeVisible();
  for (const action of ["activate", "pause", "resume"]) {
    await expect(page.getByTestId(`challenge-edition-${action}`)).toHaveCount(0);
  }
});
