import { challengeCopyFor } from "../../i18n/challenge";
import { ChallengeCodeEmail } from "../../templates/challenge-code-email";
import { type RenderedEmail, renderBoth } from "../renderBoth";

export interface ChallengeCodeInput {
  /** Language of the participant (`es`, `en`, `pt`); another one gets Spanish. */
  locale: string;
  churchName: string;
  challengeName: string;
  /** Origin of the challenge site (serves the wordmark image); empty draws a text wordmark. */
  siteUrl: string;
  recipientEmail: string;
  code: string;
  expiresInMinutes: number;
}

export function renderChallengeCodeEmail(
  input: ChallengeCodeInput,
): Promise<RenderedEmail> {
  const copy = challengeCopyFor(input.locale);
  return renderBoth(
    copy.code.subject(input.code),
    <ChallengeCodeEmail
      challengeName={input.challengeName}
      churchName={input.churchName}
      code={input.code}
      copy={copy.code}
      expiresInMinutes={input.expiresInMinutes}
      lang={copy.htmlLang}
      recipientEmail={input.recipientEmail}
      siteUrl={input.siteUrl}
    />,
  );
}
