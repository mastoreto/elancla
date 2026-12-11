import type { MarkDayReadBody, ParticipantProgressDto } from "@ancla/contracts";
import { ValidationError } from "../../../../core/errors";
import { saveProgressRow } from "../../data";
import { clampReadAt, DayNotAvailableError } from "../../domain";
import { getParticipantProgress } from "../getParticipantProgress";
import { loadEditionDays } from "../loadEditionDays";

/** Marks a published day of the active edition as read (and keeps the quiz answers, if any). */
export async function markDayRead(input: {
  organizationId: string;
  participantId: string;
  locale: string;
  day: number;
  body: MarkDayReadBody;
  now: Date;
}): Promise<ParticipantProgressDto> {
  const { days } = await loadEditionDays(input.organizationId, input.now);
  const target = days.find((day) => day.day === input.day && day.visible);
  if (!target) throw new DayNotAvailableError();
  const answers = input.body.quizAnswers;
  if (answers && answers.length > target.quizLength) {
    throw new ValidationError("There are more answers than questions", [
      {
        path: "quizAnswers",
        message: `This day has ${target.quizLength} questions`,
      },
    ]);
  }
  await saveProgressRow({
    participantId: input.participantId,
    devotionalId: target.devotionalId,
    readAt: clampReadAt(input.body.readAt, target.releaseAt, input.now),
    quizAnswers: answers,
  });
  return getParticipantProgress(input);
}
