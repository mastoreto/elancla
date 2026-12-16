import { DomainError } from "../../../../core/errors";

/** No provider is set up on this server (no OpenAI key): nothing can be generated. */
export class QuestionGeneratorNotConfiguredError extends DomainError {
  readonly status = 503;
  readonly code = "question_generator_not_configured";

  constructor() {
    super(
      "Question generation is not set up on this server: OPENAI_API_KEY is missing",
    );
  }
}

/** The provider failed or answered something unusable; `reason` is safe to show the pastoral. */
export class QuestionGenerationFailedError extends DomainError {
  readonly status = 503;
  readonly code = "question_generation_failed";

  constructor(reason: string) {
    super(`The questions could not be generated: ${reason}`);
  }
}

/** The day has no devotional text or passage the model could read. */
export class QuestionContextMissingError extends DomainError {
  readonly status = 422;
  readonly code = "question_context_missing";

  constructor() {
    super(
      "The day needs its devotional text and passage before questions can be generated",
    );
  }
}

/** The passage text could not be read (YouVersion lacks it, or the stored RV1909 does). */
export class PassageTextMissingError extends DomainError {
  readonly status = 422;
  readonly code = "passage_text_missing";

  constructor() {
    super("The Bible text of the day's passage is not loaded");
  }
}
