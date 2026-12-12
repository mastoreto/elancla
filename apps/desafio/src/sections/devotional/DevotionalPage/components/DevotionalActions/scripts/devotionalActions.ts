import { loadProgress, markDayRead } from 'src/scripts/challengeApi';

interface ActionMessages {
  quizCorrect: string;
  quizIncorrect: string;
  quizScore: string;
  marking: string;
  markRead: string;
}

const fill = (
  template: string,
  values: Record<string, string | number>
): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match)
  );

/**
 * Marks the day as read and grades the quiz in the browser (D-62: the answer travels with the
 * question; the points come from the API). Finishing the quiz also marks the day as read.
 */
export function initDevotionalActions(root: HTMLElement): void {
  const day = Number(root.dataset.day);
  const locale = root.dataset.locale ?? 'es';
  const messages = JSON.parse(root.dataset.messages ?? '{}') as ActionMessages;
  const questions = [
    ...root.querySelectorAll<HTMLElement>('[data-quiz-question]'),
  ];
  const answers: (number | null)[] = questions.map(() => null);
  const button = root.querySelector<HTMLButtonElement>('[data-mark-read]');
  const status = root.querySelector<HTMLElement>('[data-read-status]');
  const error = root.querySelector<HTMLElement>('[data-save-error]');
  const score = root.querySelector<HTMLElement>('[data-quiz-score]');

  const allAnswered = () =>
    answers.length > 0 && answers.every((answer) => answer !== null);

  function showAnswer(questionIndex: number, choice: number): void {
    const question = questions[questionIndex];
    if (!question) return;
    const correct = Number(question.dataset.correct);
    answers[questionIndex] = choice;
    const options = [
      ...question.querySelectorAll<HTMLButtonElement>('[data-quiz-option]'),
    ];
    for (const option of options) {
      const index = Number(option.dataset.quizOption);
      option.disabled = true;
      option.setAttribute('aria-pressed', String(index === choice));
      if (index === correct) option.dataset.state = 'correct';
      else if (index === choice) option.dataset.state = 'incorrect';
    }
    const feedback = question.querySelector<HTMLElement>(
      '[data-quiz-feedback]'
    );
    if (feedback) {
      feedback.textContent =
        choice === correct
          ? messages.quizCorrect
          : fill(messages.quizIncorrect, {
              answer: options[correct]?.textContent?.trim() ?? '',
            });
      feedback.hidden = false;
    }
    const explanation = question.querySelector<HTMLElement>(
      '[data-quiz-explanation]'
    );
    if (explanation) explanation.hidden = false;
  }

  function showScore(): void {
    if (!score || !allAnswered()) return;
    const right = questions.filter(
      (question, index) => Number(question.dataset.correct) === answers[index]
    ).length;
    score.textContent = fill(messages.quizScore, {
      right,
      total: questions.length,
    });
    score.hidden = false;
  }

  function showRead(): void {
    if (button) button.hidden = true;
    if (status) status.hidden = false;
  }

  async function save(): Promise<void> {
    if (!button) return;
    button.disabled = true;
    button.textContent = messages.marking;
    if (error) error.hidden = true;
    try {
      await markDayRead(
        day,
        locale,
        allAnswered() ? (answers as number[]) : undefined
      );
      showRead();
    } catch {
      if (error) error.hidden = false;
      // A quiz day hides the button until it is answered: show it again so the save can be retried.
      button.hidden = false;
    } finally {
      button.disabled = false;
      button.textContent = messages.markRead;
    }
  }

  questions.forEach((question, questionIndex) => {
    question.addEventListener('click', (event) => {
      const option = (event.target as HTMLElement).closest<HTMLElement>(
        '[data-quiz-option]'
      );
      if (!option || answers[questionIndex] !== null) return;
      showAnswer(questionIndex, Number(option.dataset.quizOption));
      if (!allAnswered()) return;
      showScore();
      void save();
    });
  });
  button?.addEventListener('click', () => void save());

  void loadProgress()
    .then((progress) => {
      const entry = progress?.entries.find((item) => item.day === day);
      if (!entry) return;
      showRead();
      entry.quizAnswers?.forEach((choice, index) => {
        if (index < questions.length) showAnswer(index, choice);
      });
      showScore();
    })
    .catch(() => undefined);
}
