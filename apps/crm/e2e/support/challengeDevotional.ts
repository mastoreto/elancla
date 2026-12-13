import type { Page } from "@playwright/test";
import { fillQuiz, type QuizQuestionInput } from "./fillQuiz";
import { expect } from "./test";

const CONTENT_ROUTE = "/el-ancla/challenges/content";

interface ArticleDaySpec {
  title: string;
  /** Created on the spot, so the day has an author. */
  authorName: string;
  passage: string;
  body: string;
  /** The questions after the article; the day has none when omitted. */
  quiz?: readonly QuizQuestionInput[];
}

/**
 * Creates an article day in the active edition (the content page opens on it), with its author,
 * text, passage and optional quiz, and publishes it. Leaves the editor of the day open.
 */
export async function publishArticleDay(page: Page, spec: ArticleDaySpec): Promise<void> {
  await page.goto(CONTENT_ROUTE);
  await page.getByTestId("challenge-devotional-new").click();
  await page.getByTestId("challenge-devotional-new-article").click();
  await page.locator("#new-devotional-title").fill(spec.title);
  await page.getByRole("button", { name: "Crear devocional" }).click();
  await expect(page.getByTestId("devotional-title")).toHaveValue(spec.title);

  await page.getByRole("button", { name: "Nuevo autor" }).click();
  await page.locator("#new-author-name").fill(spec.authorName);
  await page.locator("#new-author-title").fill("Pastor");
  await page.getByRole("button", { name: "Crear autor" }).click();
  await expect(page.getByText("Autor creado")).toBeVisible();

  await page.getByTestId("devotional-body").locator("[contenteditable=true]").fill(spec.body);
  await page.getByTestId("sermon-passage-text").fill(spec.passage);
  if (spec.quiz) await fillQuiz(page, spec.quiz);
  await page.getByTestId("devotional-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();

  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText(/publicad/i).first()).toBeVisible();
}
