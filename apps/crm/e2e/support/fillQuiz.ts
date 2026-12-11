import type { Page } from "@playwright/test";

export interface QuizQuestionInput {
  prompt: string;
  options: string[];
  /** Index of the right option. */
  correct: number;
}

/** Fills the quiz card of the devotional editor, adding one question per entry. */
export async function fillQuiz(page: Page, questions: readonly QuizQuestionInput[]): Promise<void> {
  for (const [index, question] of questions.entries()) {
    await page.getByTestId("devotional-quiz-add").click();
    const fields = page.getByRole("group", { name: `Pregunta ${index + 1}` });
    await fields.getByLabel("Pregunta", { exact: true }).fill(question.prompt);
    for (const [optionIndex, option] of question.options.entries()) {
      await fields.getByLabel(`Opción ${optionIndex + 1}`, { exact: true }).fill(option);
    }
    await fields.getByLabel(`La opción ${question.correct + 1} es la correcta`).check();
  }
}
