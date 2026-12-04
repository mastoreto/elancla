import { newsletterCopyFor } from "../../i18n/newsletter";
import { NewsletterConfirmEmail } from "../../templates/newsletter-confirm-email";
import { type RenderedEmail, renderBoth } from "../renderBoth";

export interface NewsletterConfirmInput {
  /** Language of the subscriber (`es`, `en`, `pt`); another one gets Spanish. */
  locale: string;
  churchName: string;
  recipientEmail: string;
  confirmUrl: string;
  expiresInDays: number;
}

export function renderNewsletterConfirmEmail(
  input: NewsletterConfirmInput,
): Promise<RenderedEmail> {
  const copy = newsletterCopyFor(input.locale);
  return renderBoth(
    copy.confirm.subject(input.churchName),
    <NewsletterConfirmEmail
      churchName={input.churchName}
      confirmUrl={input.confirmUrl}
      copy={copy.confirm}
      expiresInDays={input.expiresInDays}
      lang={copy.htmlLang}
      recipientEmail={input.recipientEmail}
    />,
  );
}
