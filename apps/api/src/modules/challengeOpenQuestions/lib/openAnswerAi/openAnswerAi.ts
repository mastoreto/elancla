import type {
  OpenGrade,
  OpenGradeRequest,
  OpenProposalRequest,
  OpenQuestionProposal,
} from "../../domain";

/**
 * The model behind the open questions (plan 1.16). The module talks only to this interface:
 * OpenAI in production, a deterministic fake in tests, CI and e2e.
 */
export interface OpenAnswerAi {
  /** The model that grades and proposes, stored with what it did. */
  readonly model: string;
  /** Grades one written answer against the reference. Throws when the model cannot answer. */
  grade(request: OpenGradeRequest): Promise<OpenGrade>;
  /** Proposes questions with their reference answers, within the request. */
  propose(request: OpenProposalRequest): Promise<OpenQuestionProposal[]>;
}
