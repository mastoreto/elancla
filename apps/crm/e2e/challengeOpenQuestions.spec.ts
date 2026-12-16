import type { Page } from "@playwright/test";
import { E2E_USERS, expect, login, pickDateRange, test } from "./support";

/*
 * The open questions of the challenge (plan 1.16) from the CRM: the pastoral writes a question and
 * its reference answer, asks the (fake) AI for more, approves them, and turns the serving switch
 * on and off. Grading through a participant is covered by the API tests, which can play a quiz
 * at the hardest level without the clock.
 */

const CHALLENGES_ROUTE = "/el-ancla/challenges";
const EDITIONS_ROUTE = `${CHALLENGES_ROUTE}/editions`;
const CONTENT_ROUTE = `${CHALLENGES_ROUTE}/content`;
const OPEN_QUESTIONS_ROUTE = `${CHALLENGES_ROUTE}/open-questions`;
const TEST_TIMEOUT_MS = 180_000;
const RUN_ID = Date.now().toString(36);
// A far-off year no seed or real edition uses; the edition is never activated.
const YEAR = String(2070 + (Date.now() % 20));
const EDITION_TITLE = `Abiertas e2e ${RUN_ID}`;
const DAY_TITLE = `Día abiertas ${RUN_ID}`;
const AUTHOR_NAME = `Autora abiertas e2e ${RUN_ID}`;
const OWN_PROMPT = `¿Qué recibimos en Cristo? ${RUN_ID}`;
const OWN_REFERENCE = "Toda bendición espiritual en los lugares celestiales (Ef 1:3).";
const EDITED_PROMPT = `¿Qué nos dio Dios en Cristo? ${RUN_ID}`;
/** The fake AI proposes the number of questions asked: the button asks for two. */
const PROPOSED = 2;
const SWITCH_LABEL = "Servir preguntas abiertas a los participantes";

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
  await page.getByRole("tab", { name: "Textos" }).click();
  await page.locator("#challenge-edition-title-es").fill(EDITION_TITLE);
  await page.getByTestId("challenge-edition-save").click();
  await expect(page.getByText("Edición guardada")).toBeVisible();
}

async function createArticle(page: Page, title: string): Promise<void> {
  await page.goto(`${CONTENT_ROUTE}?edicion=${YEAR}`);
  await page.getByTestId("challenge-devotional-new").click();
  await page.getByTestId("challenge-devotional-new-article").click();
  await page.locator("#new-devotional-title").fill(title);
  await page.getByRole("button", { name: "Crear devocional" }).click();
  await expect(page).toHaveURL(new RegExp(`${CONTENT_ROUTE}/[0-9a-f-]{36}$`));
  await expect(page.getByTestId("devotional-title")).toHaveValue(title);
}

test.describe.configure({ mode: "serial" });

test("an admin writes, proposes, edits and approves the open questions of a day", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  await createEdition(page);
  await createArticle(page, DAY_TITLE);

  await page.getByRole("button", { name: "Nuevo autor" }).click();
  await page.locator("#new-author-name").fill(AUTHOR_NAME);
  await page.locator("#new-author-title").fill("Maestra");
  await page.getByRole("button", { name: "Crear autor" }).click();
  await expect(page.getByText("Autor creado")).toBeVisible();
  await page
    .getByTestId("devotional-body")
    .locator("[contenteditable=true]")
    .fill("Dios nos bendijo en Cristo con toda bendición espiritual.");
  await page.getByTestId("sermon-passage-text").fill("Efesios 1:3-14");
  await page.getByTestId("devotional-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();

  await page.getByRole("tab", { name: /^Preguntas/ }).click();
  await expect(page.getByText("Todavía no hay preguntas abiertas en este día.")).toBeVisible();

  // The pastoral's own question is approved at once, since they wrote it.
  await page.getByTestId("open-question-new").click();
  const sheet = page.getByRole("dialog");
  await sheet.locator("#open-question-prompt").fill(OWN_PROMPT);
  await sheet.locator("#open-question-reference").fill(OWN_REFERENCE);
  await page.getByTestId("open-question-save").click();
  await expect(page.getByText("Pregunta guardada")).toBeVisible();
  const own = page.getByTestId("open-question-row").filter({ hasText: OWN_PROMPT });
  await expect(own).toContainText("Aprobada");
  await expect(own).toContainText(OWN_REFERENCE);

  // The AI's proposals wait for review.
  await page.getByTestId("open-question-propose").click();
  await expect(page.getByText(`${PROPOSED} preguntas propuestas, por revisar.`)).toBeVisible();
  const pending = page.getByTestId("open-question-row").filter({ hasText: "Por revisar" });
  await expect(pending).toHaveCount(PROPOSED);
  await pending.first().getByTestId("open-question-approve").click();
  await expect(pending).toHaveCount(PROPOSED - 1);

  // Editing keeps the status; the text changes.
  await own.getByTestId("open-question-edit").click();
  await sheet.locator("#open-question-prompt").fill(EDITED_PROMPT);
  await page.getByTestId("open-question-save").click();
  await expect(page.getByText("Pregunta guardada")).toBeVisible();
  const edited = page.getByTestId("open-question-row").filter({ hasText: EDITED_PROMPT });
  await expect(edited).toContainText("Aprobada");

  // Discarding takes it out of what is served.
  await edited.getByTestId("open-question-discard").click();
  await expect(edited).toContainText("Descartada");
});

test("an admin turns the serving of open questions on and off and sees the answers page", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  await page.goto(`${OPEN_QUESTIONS_ROUTE}?edicion=${YEAR}`);
  await expect(page.getByTestId("open-questions-page")).toBeVisible();
  await expect(page.getByTestId("open-answers-empty")).toBeVisible();

  const serving = page.getByRole("switch", { name: SWITCH_LABEL });
  await expect(serving).not.toBeChecked();
  await serving.click();
  await expect(page.getByText(/Preguntas abiertas activadas/)).toBeVisible();
  await expect(serving).toBeChecked();
  await serving.click();
  await expect(page.getByText(/Preguntas abiertas apagadas/)).toBeVisible();
  await expect(serving).not.toBeChecked();
});
