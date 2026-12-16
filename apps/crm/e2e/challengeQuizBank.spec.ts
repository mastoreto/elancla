import type { Browser, Locator, Page } from "@playwright/test";
import {
  activateEdition,
  createEditionInFreeYear,
  DESAFIO_URL,
  E2E_USERS,
  editionRow,
  expect,
  login,
  pauseEdition,
  publishArticleDay,
  registerParticipant,
  test,
} from "./support";

/*
 * The adaptive quiz end to end (plan 1.14): the pastoral generates the bank of a day with the fake
 * generator (QUESTION_GENERATOR=fake in .env.test) and approves it; a participant is served five
 * bank questions, leaves and comes back, sends the answers, and the points with the penalty show
 * up in Progreso and in the CRM ranking, next to the repetition of the day.
 */

const CHALLENGES_ROUTE = "/el-ancla/challenges";
const EDITIONS_ROUTE = `${CHALLENGES_ROUTE}/editions`;
const TEST_TIMEOUT_MS = 180_000;
/** The challenge site caches the edition for a moment (SITE_CONFIG_TTL_MS). */
const SITE_POLL_TIMEOUT_MS = 20_000;
const RUN_ID = Date.now().toString(36);
const EDITION_TITLE = `Bancos e2e ${RUN_ID}`;
const DAY_TITLE = `Bendecidos e2e ${RUN_ID}`;
const AUTHOR_NAME = `Autor banco ${RUN_ID}`;
const PARTICIPANT_EMAIL = `banco-${RUN_ID}@example.test`;
const PARTICIPANT_NAME = `Persona banco ${RUN_ID}`;
const START_QUIZ = "Aceptar";
const FIRST_LEVEL_META = "Nivel 1 · Vale 5 puntos";
const LEAVE_MIN_AWAY_MS = 1200;

/** The fake generator writes 25 questions per level; the author's two join the first level. */
const QUESTIONS_PER_LEVEL = 25;
const QUESTIONS_PER_QUIZ = 5;
/**
 * 5 for answering, 5 for each of the five hits at level 1 and 7.5 off for the one leave (22,5),
 * plus the 10 of reading the article, which sending the quiz marks as read.
 */
const TOTAL_POINTS_TEXT = "32,5";

// The fake generator's question number N has its right answer at option N % 3 ("Opción A" for 0,
// "B" for 1, "C" for 2), so the author's quiz is written the same way and the spec can answer any
// question it is served by reading the number in its prompt.
const OPTION_LABELS = ["Opción A", "Opción B", "Opción C"] as const;
const PROMPT_NUMBER = /^Pregunta (\d+) de nivel/;
const AUTHOR_QUIZ = [
  { prompt: "Pregunta 3 de nivel 1 (autor)", options: ["Opción A", "Opción B"], correct: 0 },
  { prompt: "Pregunta 6 de nivel 1 (autor)", options: ["Opción A", "Opción B"], correct: 0 },
];

let dayEditorUrl = "";

async function adminPage(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await login(page, E2E_USERS.admin);
  return page;
}

/** Opens the day's quiz on the challenge site, from its reading, and starts it past the warning. */
async function startQuiz(page: Page): Promise<Locator> {
  const devotional = page.getByTestId("challenge-devotional").filter({ hasText: DAY_TITLE });
  await expect(async () => {
    await page.goto(`${DESAFIO_URL}/lecturas`);
    await expect(devotional).toBeVisible();
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });
  await devotional.getByRole("link").click();
  await page.getByRole("link", { name: "Responder el cuestionario" }).click();
  const quiz = page.getByTestId("devotional-quiz");
  await quiz.getByRole("button", { name: START_QUIZ }).click();
  await expect(quiz.getByTestId("devotional-quiz-meta").first()).toHaveText(FIRST_LEVEL_META);
  return quiz;
}

/**
 * Picks the right option of every question served, one at a time, from the number in its
 * prompt, and moves on to the next one (the last one is left for the caller to send).
 */
async function answerAll(quiz: Locator): Promise<void> {
  await expect(quiz.locator("[data-quiz-question]")).toHaveCount(QUESTIONS_PER_QUIZ);
  for (let index = 0; index < QUESTIONS_PER_QUIZ; index += 1) {
    const question = quiz.locator("[data-quiz-question]:visible");
    // biome-ignore lint/performance/noAwaitInLoops: the questions show one after the other.
    const prompt = (await question.locator("[data-quiz-prompt]").textContent()) ?? "";
    const number = Number(prompt.match(PROMPT_NUMBER)?.[1]);
    expect(Number.isInteger(number), `Unexpected question: ${prompt}`).toBe(true);
    await question
      .getByRole("button", { name: OPTION_LABELS[number % OPTION_LABELS.length], exact: true })
      .click();
    if (index < QUESTIONS_PER_QUIZ - 1) {
      await question.getByRole("button", { name: "Siguiente pregunta" }).click();
    }
  }
}

test.describe.configure({ mode: "serial" });

test.afterAll(async ({ browser }) => {
  // The edition must not stay active for the specs that follow, even if a test above failed.
  const page = await adminPage(browser);
  await page.goto(EDITIONS_ROUTE);
  if ((await editionRow(page, EDITION_TITLE).count()) > 0) {
    const status = editionRow(page, EDITION_TITLE).getByTestId("challenge-edition-status");
    if ((await status.textContent()) === "Activa") await pauseEdition(page, EDITION_TITLE);
  }
  await page.context().close();
});

test("an admin generates the bank of a published day and approves the first level", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  await createEditionInFreeYear(page, EDITION_TITLE);
  await activateEdition(page, EDITION_TITLE);
  // The day carries an author quiz: it is what makes the site offer a quiz for it, and the bank
  // serves it together with the generated questions.
  await publishArticleDay(page, {
    title: DAY_TITLE,
    authorName: AUTHOR_NAME,
    passage: "Efesios 1:3-14",
    body: "Dios nos bendijo en Cristo con toda bendición espiritual.",
    quiz: AUTHOR_QUIZ,
  });
  dayEditorUrl = page.url();

  await page.getByRole("tab", { name: /^Preguntas/ }).click();
  const level = page.getByTestId("question-level-1");
  await page.getByTestId("questions-generate").click();
  await expect(
    page.getByText(`Se generaron ${QUESTIONS_PER_LEVEL * 3} preguntas para revisar.`),
  ).toBeVisible();
  await expect(level.getByTestId("question-row")).toHaveCount(QUESTIONS_PER_LEVEL);

  await page.getByTestId("question-approve-all-1").click();
  await page.getByRole("dialog").getByRole("button", { name: "Aprobar todas" }).click();
  await expect(level.getByTestId("question-approved-counter")).toHaveText(
    `Aprobadas: ${QUESTIONS_PER_LEVEL} de 20`,
  );
  // Nobody was served a quiz yet, so there is nothing to compare.
  await expect(level.getByTestId("question-repetition")).toHaveText(
    "Repetición: sin datos todavía",
  );
});

test("a participant plays a bank quiz with a leave and the CRM shows what it cost", async ({
  page,
  browser,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  const quiz = await startQuiz(page);
  // Five questions of the bank (the day's author quiz alone has two), each worth its level's 5.
  await expect(quiz.locator("[data-quiz-question]")).toHaveCount(QUESTIONS_PER_QUIZ);
  await expect(
    quiz.getByTestId("devotional-quiz-meta").filter({ hasText: FIRST_LEVEL_META }),
  ).toHaveCount(QUESTIONS_PER_QUIZ);

  // Leaving the page for a moment costs 7.5 points: the warning says so when they are back.
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(LEAVE_MIN_AWAY_MS);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(quiz.getByTestId("devotional-quiz-left-warning")).toContainText(
    "Esa salida te costó 7,5 puntos",
  );

  await answerAll(quiz);
  await quiz.getByTestId("devotional-quiz-submit").click();
  await expect(quiz.getByTestId("devotional-quiz-score")).toHaveText(
    `Respondiste bien ${QUESTIONS_PER_QUIZ} de ${QUESTIONS_PER_QUIZ}.`,
  );
  // The result adds the article's reading to the quiz's points.
  await expect(quiz.getByTestId("devotional-quiz-points")).toHaveText(`+${TOTAL_POINTS_TEXT}`);
  await expect(quiz.getByTestId("devotional-quiz-penalty")).toContainText("−7,5");

  const progress = `${DESAFIO_URL}/progreso`;
  await page.goto(progress);
  await expect(page.getByTestId("my-challenge-points")).toHaveText(TOTAL_POINTS_TEXT);
  // Signing up keeps the points, and puts the person in the CRM ranking.
  await page.goto(`${DESAFIO_URL}/configuracion`);
  await registerParticipant(page, { email: PARTICIPANT_EMAIL, name: PARTICIPANT_NAME });
  await page.goto(progress);
  await expect(page.getByTestId("my-challenge-points")).toHaveText(TOTAL_POINTS_TEXT);

  // A second person is served the least served questions, so they share none with the first.
  const other = await (await browser.newContext()).newPage();
  const otherQuiz = await startQuiz(other);
  await expect(otherQuiz.locator("[data-quiz-question]")).toHaveCount(QUESTIONS_PER_QUIZ);
  await other.context().close();

  const crm = await adminPage(browser);
  // The ranking opens on the active edition: the points after the penalty and the leave itself.
  await crm.goto(CHALLENGES_ROUTE);
  const row = crm
    .getByTestId("challenge-ranking")
    .getByTestId("challenge-ranking-row")
    .filter({ hasText: PARTICIPANT_NAME });
  await expect(row).toHaveCount(1);
  await expect(row.getByTestId("challenge-ranking-points")).toHaveText(TOTAL_POINTS_TEXT);
  await expect(row.getByTestId("challenge-ranking-leaves")).toHaveText("1");
  await expect(row.getByTestId("challenge-ranking-penalty")).toContainText("7,5");

  // Nobody has missed a question ten times yet; the card says so instead of listing noise.
  await expect(crm.getByTestId("challenge-hard-questions")).toContainText("se sirvió 10 veces");
  // The server flags a quiz sent very fast; this run takes a few seconds, so the card either lists
  // the attempt or says there is none, depending on how quickly it went.
  const flagged = crm.getByTestId("challenge-flagged-attempts");
  await expect(
    flagged
      .getByTestId("challenge-flagged-attempt-row")
      .or(flagged.getByText("No hay intentos marcados."))
      .first(),
  ).toBeVisible();

  // Two people at the same level with no question in common: 0% repetition and no warning.
  await crm.goto(dayEditorUrl);
  await crm.getByRole("tab", { name: /^Preguntas/ }).click();
  const level = crm.getByTestId("question-level-1");
  await expect(level.getByTestId("question-repetition")).toHaveText("Repetición: 0 % · 2 intentos");
  await expect(level.getByTestId("question-repetition-warning")).toHaveCount(0);
  await crm.context().close();

  // Erasure from the site (Ley 18.331), so the ranking of the next specs starts clean.
  await page.goto(`${DESAFIO_URL}/cuenta-y-privacidad`);
  await page.getByTestId("my-challenge-delete").click();
  await page.getByTestId("my-challenge-delete-continue").click();
  await page.getByTestId("my-challenge-delete-input").fill("BORRAR");
  await page.getByTestId("my-challenge-delete-confirm").click();
  await expect(page.getByTestId("my-challenge-delete-status")).toHaveText(
    "Listo: borramos tus datos.",
  );
});
