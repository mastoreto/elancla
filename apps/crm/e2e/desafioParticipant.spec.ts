import type { Browser, Page } from "@playwright/test";
import {
  activateEdition,
  createEditionInFreeYear,
  DESAFIO_URL,
  E2E_USERS,
  expect,
  fillQuiz,
  login,
  pauseEdition,
  publishArticleDay,
  registerParticipant,
  test,
} from "./support";

/*
 * A participant of the summer challenge (D-62 to D-64), end to end: the CRM publishes a devotional
 * with a quiz, a visitor answers it on the challenge site (through its BFF, D-63), follows their
 * progress, signs up with an emailed code, shows up in the CRM and erases their data.
 */

const CHALLENGES_ROUTE = "/el-ancla/challenges";
const EDITIONS_ROUTE = `${CHALLENGES_ROUTE}/editions`;
const CONTENT_ROUTE = `${CHALLENGES_ROUTE}/content`;
const PARTICIPANTS_ROUTE = `${CHALLENGES_ROUTE}/participants`;
const TEST_TIMEOUT_MS = 180_000;
/** The challenge site caches the edition for a moment (SITE_CONFIG_TTL_MS). */
const SITE_POLL_TIMEOUT_MS = 20_000;
const RUN_ID = Date.now().toString(36);
const EDITION_TITLE = `Génesis e2e ${RUN_ID}`;
const DEVOTIONAL_TITLE = `En el principio e2e ${RUN_ID}`;
const QUIZ_TITLE = `Preguntas e2e ${RUN_ID}`;
const AUTHOR_NAME = `Autor participante ${RUN_ID}`;
const PARTICIPANT_EMAIL = `participante-${RUN_ID}@example.test`;
const PROGRESS_PAGE = /\/progreso$/;

const QUIZ = [
  { prompt: "¿Qué creó Dios primero?", options: ["La luz", "El mar"], correct: 0 },
  { prompt: "¿En cuántos días?", options: ["Siete", "Seis, y el séptimo descansó"], correct: 1 },
];

// A stand-alone quiz takes the day after the article; both options of each question differ from
// the article's quiz so the answers can be told apart.
const STANDALONE_QUIZ = [
  { prompt: "¿Quién creó los cielos?", options: ["Dios", "Nadie"], correct: 0 },
  {
    prompt: "¿Cómo era la tierra al inicio?",
    options: ["Desordenada y vacía", "Ya habitada"],
    correct: 0,
  },
];

// The points rules of D-62 and plan 1.14: an article read is worth 10, a quiz answered 5 and each
// right answer 5 (level 1); leaving the quiz takes 7.5 off. The article's quiz is answered [0, 0]
// against [0, 1] (1 right); the stand-alone quiz [0, 0] against [0, 0] (2 right) with one leave,
// and it is a quiz day, so it has no reading.
const ARTICLE_POINTS = 10 + 5 + 1 * 5;
const STANDALONE_QUIZ_POINTS = 5 + 2 * 5 - 7.5;
const TOTAL_POINTS = ARTICLE_POINTS + STANDALONE_QUIZ_POINTS;
/** Halves show with a decimal comma in Spanish. */
const TOTAL_TEXT = String(TOTAL_POINTS).replace(".", ",");
const START_QUIZ = "Aceptar";
const LEAVE_MIN_AWAY_MS = 1200;
const PARTICIPANT_NAME = "Participante e2e";

async function adminPage(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await login(page, E2E_USERS.admin);
  return page;
}

/** The participants page opens on the active edition, the one this spec keeps active. */
async function openParticipants(page: Page): Promise<void> {
  await page.goto(PARTICIPANTS_ROUTE);
  await expect(page.getByTestId("challenge-participants")).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test("an admin publishes a devotional with a quiz in an active edition", async ({ page }) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);
  await createEditionInFreeYear(page, EDITION_TITLE);
  await activateEdition(page, EDITION_TITLE);

  // The content page opens on the active edition.
  await publishArticleDay(page, {
    title: DEVOTIONAL_TITLE,
    authorName: AUTHOR_NAME,
    passage: "Génesis 1",
    body: "Luz",
    quiz: QUIZ,
  });

  // A stand-alone quiz on the next day, about the article, with no body.
  await page.goto(CONTENT_ROUTE);
  await page.getByTestId("challenge-devotional-new").click();
  await page.getByTestId("challenge-devotional-new-quiz").click();
  await page.locator("#new-devotional-title").fill(QUIZ_TITLE);
  await page.getByRole("button", { name: "Crear cuestionario" }).click();
  await expect(page.getByTestId("devotional-title")).toHaveValue(QUIZ_TITLE);
  await fillQuiz(page, STANDALONE_QUIZ);
  await page.getByRole("combobox", { name: "Autor", exact: true }).click();
  await page.getByRole("option", { name: AUTHOR_NAME }).click();
  await page.getByTestId("sermon-passage-text").fill("Génesis 1");
  await page.getByRole("combobox", { name: "Vinculado al artículo" }).click();
  await page.getByRole("option", { name: new RegExp(DEVOTIONAL_TITLE) }).click();
  await page.getByTestId("devotional-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText(/publicad/i).first()).toBeVisible();
});

test("a visitor answers the quiz, follows their progress, signs up and erases their data", async ({
  page,
  browser,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  const readings = `${DESAFIO_URL}/lecturas`;
  const devotional = page.getByTestId("challenge-devotional").filter({ hasText: DEVOTIONAL_TITLE });
  await expect(async () => {
    await page.goto(readings);
    await expect(devotional).toBeVisible();
  }).toPass({ timeout: SITE_POLL_TIMEOUT_MS });

  // The quiz opens full screen from the reading and is graded on the server: a warning first,
  // then one question at a time, with no answers until it is sent.
  await devotional.getByRole("link").click();
  await page.getByRole("link", { name: "Responder el cuestionario" }).click();
  const quiz = page.getByTestId("devotional-quiz");
  await expect(quiz.getByTestId("devotional-quiz-gate")).toContainText(
    "alguna que otra penalización por abandonar el cuestionario",
  );
  await expect(quiz.getByRole("button", { name: "La luz" })).toHaveCount(0);
  await quiz.getByRole("button", { name: START_QUIZ }).click();
  // Everybody starts at the first level, and each question says what a hit is worth. The author's
  // quiz is what the bank holds for this day, so it is the whole quiz (2 questions).
  const meta = quiz.getByTestId("devotional-quiz-meta");
  await expect(meta).toHaveCount(2);
  await expect(meta.first()).toHaveText("Nivel 1 · Vale 5 puntos");
  await expect(meta.last()).toHaveText("Nivel 1 · Vale 5 puntos");
  // The first answer is right, the second wrong; nothing says so until the answers are sent.
  await quiz.getByRole("button", { name: "La luz" }).click();
  await quiz.getByRole("button", { name: "Siguiente pregunta" }).click();
  await quiz.getByRole("button", { name: "Siete" }).click();
  await quiz.getByTestId("devotional-quiz-submit").click();
  // The result: the server's grade, the right answer of the missed question, and the points of
  // the reading and its quiz; sending it marks the day as read.
  await expect(quiz.getByTestId("devotional-quiz-score")).toHaveText("Respondiste bien 1 de 2.");
  await expect(
    quiz.getByText("Elegiste «Siete». Era: «Seis, y el séptimo descansó»"),
  ).toBeVisible();
  await expect(quiz.getByTestId("devotional-quiz-points")).toHaveText(`+${ARTICLE_POINTS}`);
  await expect(quiz.getByTestId("devotional-quiz-penalty")).toBeHidden();
  await expect(quiz.getByTestId("devotional-read-status")).toBeVisible();

  // Kept by the API: a reload opens the graded result with the day read.
  await page.reload();
  await expect(quiz.getByTestId("devotional-read-status")).toBeVisible();
  await expect(quiz.getByTestId("devotional-quiz-score")).toHaveText("Respondiste bien 1 de 2.");
  await expect(quiz.getByTestId("devotional-quiz-gate")).toBeHidden();

  await page.goto(readings);
  await expect(devotional.getByText("Quiz hecho")).toBeVisible();
  await expect(page.getByTestId("readings-progress")).toContainText("1 de 2");

  // The article points at its quiz; the quiz day is in the list with its badge.
  const quizDay = page.getByTestId("challenge-devotional").filter({ hasText: QUIZ_TITLE });
  await expect(quizDay.getByTestId("quiz-badge")).toHaveText("Cuestionario");
  await devotional.getByRole("link").click();
  await page.getByTestId("linked-devotional").getByRole("link", { name: QUIZ_TITLE }).click();

  // The stand-alone quiz: its title and questions, linked back to the article, no "mark as read".
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(QUIZ_TITLE);
  await expect(page.getByTestId("linked-devotional")).toContainText("Sobre el artículo");
  await expect(
    page.getByTestId("linked-devotional").getByRole("link", { name: DEVOTIONAL_TITLE }),
  ).toBeVisible();
  const standalone = page.getByTestId("devotional-quiz");
  await expect(page.getByTestId("devotional-mark-read")).toBeHidden();
  await standalone.getByRole("button", { name: START_QUIZ }).click();
  // The leave watchers start once the attempt is open, so wait for the questions first.
  await expect(standalone.getByRole("button", { name: "Dios" })).toBeVisible();
  // Leaving the page for a moment costs 7.5 points: the warning says so when the visitor is back.
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(LEAVE_MIN_AWAY_MS);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(standalone.getByTestId("devotional-quiz-left-warning")).toContainText(
    "Esa salida te costó 7,5 puntos",
  );
  await standalone.getByRole("button", { name: "Dios" }).click();
  await standalone.getByRole("button", { name: "Siguiente pregunta" }).click();
  await standalone.getByRole("button", { name: "Desordenada y vacía" }).click();
  await standalone.getByTestId("devotional-quiz-submit").click();
  await expect(page.getByTestId("devotional-quiz-score")).toHaveText("Respondiste bien 2 de 2.");
  // A quiz day has no reading: 5 + 2 × 5 − 7,5.
  await expect(page.getByTestId("devotional-quiz-points")).toHaveText("+7,5");
  await expect(page.getByTestId("devotional-quiz-penalty")).toContainText("7,5");
  await expect(page.getByTestId("devotional-read-status")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("devotional-read-status")).toBeVisible();
  await expect(page.getByTestId("devotional-quiz-score")).toHaveText("Respondiste bien 2 de 2.");

  await page.goto(readings);
  await expect(page.getByTestId("readings-progress")).toContainText("2 de 2");
  // A finished week folds into its "completa" bar: open it to see the days.
  await page.getByRole("button", { name: /Semana 1 completa/ }).click();
  await expect(quizDay.getByText("Quiz hecho")).toBeVisible();

  // The old "Mi desafío" address lands on the progress page.
  await page.goto(`${DESAFIO_URL}/mi-desafio`);
  await expect(page).toHaveURL(PROGRESS_PAGE);
  await expect(page.getByTestId("my-challenge-days-read")).toHaveText("2 de 2");
  await expect(page.getByTestId("my-challenge-streak")).toHaveText("2 días");
  await page.getByRole("tab", { name: "Logros" }).click();
  const achievements = page.getByTestId("my-challenge-achievement");
  await expect(achievements.filter({ hasText: "Primera lectura" })).toHaveAttribute(
    "data-earned",
    "true",
  );
  await expect(achievements.filter({ hasText: "Primer cuestionario" })).toHaveAttribute(
    "data-earned",
    "true",
  );
  await expect(achievements.filter({ hasText: "Desafío completo" })).toHaveAttribute(
    "data-earned",
    "true",
  );

  // Points: 20 for the article and its quiz plus 7,5 for the stand-alone quiz (15 less one leave).
  await expect(page.getByTestId("my-challenge-points")).toHaveText(TOTAL_TEXT);
  await page.goto(`${DESAFIO_URL}/ranking`);
  const ranking = page.getByTestId("my-challenge-ranking");
  const anonymousRow = ranking
    .getByTestId("my-challenge-ranking-row")
    .filter({ hasText: "Anónimo" })
    .filter({ hasText: `${TOTAL_TEXT} pts` });
  await expect(anonymousRow.first()).toBeVisible();
  await expect(ranking.getByTestId("my-challenge-ranking-me")).toContainText(`${TOTAL_TEXT} pts`);
  await expect(
    ranking.getByTestId("my-challenge-ranking-week").getByRole("tab", { selected: true }),
  ).toHaveText("Sem. 1");

  // Settings: the test environment has no VAPID keys, so the reminder says so instead of failing.
  await page.goto(`${DESAFIO_URL}/configuracion`);
  await page.getByTestId("my-challenge-reminder").click();
  await expect(page.getByTestId("my-challenge-reminder-status")).toHaveText(
    "Los recordatorios todavía no están disponibles.",
  );

  // Optional sign-up with the emailed code.
  await registerParticipant(page, { email: PARTICIPANT_EMAIL, name: PARTICIPANT_NAME });

  // The name is hidden until the participant opts in; then the ranking shows it.
  const showName = page.getByTestId("my-challenge-show-name");
  await expect(showName).not.toBeChecked();
  await showName.click();
  await expect(showName).toBeChecked();
  await expect(page.getByTestId("my-challenge-show-name-status")).toHaveText(
    "Listo: guardamos tu preferencia.",
  );
  await page.goto(`${DESAFIO_URL}/progreso`);
  await expect(page.getByTestId("my-challenge-days-read")).toHaveText("2 de 2");
  await expect(page.getByTestId("my-challenge-points")).toHaveText(TOTAL_TEXT);
  await page.goto(`${DESAFIO_URL}/ranking`);
  const namedRow = ranking
    .getByTestId("my-challenge-ranking-row")
    .filter({ hasText: PARTICIPANT_NAME });
  await expect(namedRow.first()).toContainText(`${TOTAL_TEXT} pts`);

  // The CRM lists the registered participant with their progress.
  const crm = await adminPage(browser);
  await openParticipants(crm);
  const row = crm.getByTestId("challenge-participant-row").filter({ hasText: PARTICIPANT_EMAIL });
  await expect(row).toContainText("Completó");

  // The Resumen ranking has them too, with the total points (it opens on the active edition).
  await crm.goto(CHALLENGES_ROUTE);
  const rankingRow = crm
    .getByTestId("challenge-ranking")
    .getByTestId("challenge-ranking-row")
    .filter({ hasText: PARTICIPANT_NAME });
  await expect(rankingRow).toHaveCount(1);
  await expect(rankingRow.getByTestId("challenge-ranking-points")).toHaveText(TOTAL_TEXT);

  // Erasure from the site (Ley 18.331): the CRM no longer lists them.
  await page.goto(`${DESAFIO_URL}/cuenta-y-privacidad`);
  await page.getByTestId("my-challenge-delete").click();
  await page.getByTestId("my-challenge-delete-continue").click();
  await page.getByTestId("my-challenge-delete-input").fill("BORRAR");
  await page.getByTestId("my-challenge-delete-confirm").click();
  await expect(page.getByTestId("my-challenge-delete-status")).toHaveText(
    "Listo: borramos tus datos.",
  );
  await expect(page.getByTestId("my-challenge-registered")).toBeHidden();
  await page.goto(`${DESAFIO_URL}/progreso`);
  await expect(page.getByTestId("my-challenge-days-read")).toHaveText("0 de 2");
  await openParticipants(crm);
  await expect(row).toHaveCount(0);
});

test("the edition is deactivated so the other specs start clean", async ({ page }) => {
  await login(page, E2E_USERS.admin);
  await page.goto(EDITIONS_ROUTE);
  await pauseEdition(page, EDITION_TITLE);
});
