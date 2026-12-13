import type { Page } from "@playwright/test";
import { E2E_USERS, expect, login, pickDateRange, test } from "./support";

const CHALLENGES_ROUTE = "/el-ancla/challenges";
const EDITIONS_ROUTE = `${CHALLENGES_ROUTE}/editions`;
const TEST_TIMEOUT_MS = 180_000;
const RUN_ID = Date.now().toString(36);
// A far-off year no seed or real edition uses, different on each run. The bank does not depend on
// the edition being released, so it is never activated and no other spec is affected.
const YEAR = String(2060 + (Date.now() % 30));
const CONTENT_ROUTE = `${CHALLENGES_ROUTE}/content`;
const EDITION_TITLE = `Preguntas e2e ${RUN_ID}`;
const DAY_TITLE = `Día con texto ${RUN_ID}`;
const EMPTY_DAY_TITLE = `Día sin texto ${RUN_ID}`;
const AUTHOR_NAME = `Autora preguntas e2e ${RUN_ID}`;
/** The fake generator (QUESTION_GENERATOR=fake in .env.test) writes 25 questions per level. */
const QUESTIONS_PER_LEVEL = 25;
const EDITED_PROMPT = `¿Qué recibimos en Cristo? ${RUN_ID}`;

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

test("an admin generates the questions of a day with the fake generator and reviews them", async ({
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
  const level = page.getByTestId("question-level-1");
  await expect(level.getByTestId("question-approved-counter")).toHaveText("Aprobadas: 0 de 20");
  await expect(level.getByText("Todavía no hay preguntas.")).toBeVisible();

  await page.getByTestId("questions-generate").click();
  await expect(
    page.getByText(`Se generaron ${QUESTIONS_PER_LEVEL * 3} preguntas para revisar.`),
  ).toBeVisible();
  await expect(level.getByTestId("question-row")).toHaveCount(QUESTIONS_PER_LEVEL);

  // One by one, then the rest of the level together; the warning goes away at 17 approved.
  await level.getByTestId("question-row").first().getByTestId("question-approve").click();
  await expect(level.getByTestId("question-approved-counter")).toHaveText("Aprobadas: 1 de 20");
  await expect(level.getByText(/Hay menos de 17 preguntas aprobadas/)).toBeVisible();
  await page.getByTestId("question-approve-all-1").click();
  await page.getByRole("dialog").getByRole("button", { name: "Aprobar todas" }).click();
  await expect(level.getByTestId("question-approved-counter")).toHaveText(
    `Aprobadas: ${QUESTIONS_PER_LEVEL} de 20`,
  );
  await expect(level.getByText(/Hay menos de 17 preguntas aprobadas/)).toHaveCount(0);

  // Editing keeps the status; the text changes.
  await level.getByTestId("question-row").first().getByTestId("question-edit").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Pregunta", { exact: true }).fill(EDITED_PROMPT);
  await sheet.getByLabel("Explicación (opcional)").fill("Efesios 1:3 dice que nos bendijo.");
  await page.getByTestId("question-save").click();
  await expect(page.getByText("Pregunta guardada")).toBeVisible();
  await expect(level.getByTestId("question-row").filter({ hasText: EDITED_PROMPT })).toBeVisible();

  // The other levels are still waiting for review; discarding one leaves a hole for the batch to fill.
  await page.getByRole("tab", { name: /^Nivel 2/ }).click();
  const second = page.getByTestId("question-level-2");
  await expect(second.getByTestId("question-approved-counter")).toHaveText("Aprobadas: 0 de 20");
  await expect(second.getByTestId("question-row")).toHaveCount(QUESTIONS_PER_LEVEL);
  await second.getByTestId("question-row").first().getByTestId("question-discard").click();
  await expect(second.getByTestId("question-row").first()).toContainText("Descartada");
});

test("an admin queues the questions of the edition, sees the skipped days and refreshes the batch", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  await createArticle(page, EMPTY_DAY_TITLE);

  await page.goto(EDITIONS_ROUTE);
  const row = page.getByTestId("challenge-edition-row").filter({ hasText: EDITION_TITLE });
  await row.getByTestId("challenge-edition-actions").click();
  await page.getByTestId("challenge-edition-edit").click();
  await page.getByRole("tab", { name: "Preguntas" }).click();

  await expect(page.getByText("Todavía no se pidió ningún lote.")).toBeVisible();
  await page.getByTestId("edition-questions-generate").click();
  await page.getByRole("dialog").getByRole("button", { name: "Generar", exact: true }).click();

  // Only the hole left by the discarded question is asked for; the day without text is skipped
  // and listed so the pastoral knows it is still missing.
  await expect(page.getByText("Se envió 1 pedido")).toBeVisible();
  const skipped = page.getByTestId("edition-questions-skipped");
  await expect(skipped).toContainText(EMPTY_DAY_TITLE);
  await expect(skipped).toContainText("Sin texto de devocional");
  await expect(skipped).not.toContainText(DAY_TITLE);
  await expect(page.getByTestId("edition-questions-batches")).toContainText("En proceso");

  // The fake provider answers at once: "Actualizar" stores the question as pending.
  await page.getByTestId("edition-questions-refresh").click();
  await expect(page.getByText("Llegó 1 pregunta nueva para revisar.")).toBeVisible();
  await expect(page.getByTestId("edition-questions-batches")).toContainText("Terminado");
});
