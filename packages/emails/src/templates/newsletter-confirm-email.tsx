import { Hr, Section, Text } from "@react-email/components";
import { EmailHero } from "../components/email-hero";
import { EmailButton, EmailFallbackLink } from "../components/email-parts";
import { NewsletterLayout } from "../components/newsletter-layout";
import {
  type NewsletterEmailCopy,
  newsletterCopyFor,
} from "../i18n/newsletter";
import { emailColors, emailStyles } from "../theme";

export interface NewsletterConfirmEmailProps {
  copy: NewsletterEmailCopy["confirm"];
  lang: string;
  churchName: string;
  recipientEmail: string;
  confirmUrl: string;
  expiresInDays: number;
}

const footerStyle = { ...emailStyles.footer, margin: "0 0 8px" } as const;

export function NewsletterConfirmEmail({
  copy,
  lang,
  churchName,
  recipientEmail,
  confirmUrl,
  expiresInDays,
}: NewsletterConfirmEmailProps) {
  return (
    <NewsletterLayout
      churchName={churchName}
      footer={
        <Text style={footerStyle}>
          {copy.reason}{" "}
          <b style={{ color: emailColors.tintaSuave }}>{recipientEmail}</b>
        </Text>
      }
      lang={lang}
      preview={copy.subject(churchName)}
    >
      <EmailHero glyph="✉" tone="gold" />
      <Section style={emailStyles.content}>
        <Text style={emailStyles.heading}>{copy.heading}</Text>
        <Text style={emailStyles.text}>{copy.intro(churchName)}</Text>
        <EmailButton href={confirmUrl}>{copy.button}</EmailButton>
        <Text style={{ ...emailStyles.small, margin: "22px 0 0" }}>
          {copy.expiry(expiresInDays)} {copy.ignore}
        </Text>
        <Hr style={emailStyles.rule} />
        <Text style={emailStyles.tiny}>
          <EmailFallbackLink label={copy.fallback} url={confirmUrl} />
        </Text>
      </Section>
    </NewsletterLayout>
  );
}

NewsletterConfirmEmail.PreviewProps = {
  copy: newsletterCopyFor("es").confirm,
  lang: "es",
  churchName: "Iglesia El Ancla",
  recipientEmail: "maria@example.org",
  confirmUrl: "https://elancla.org/newsletter/confirmar?token=abc",
  expiresInDays: 7,
} satisfies NewsletterConfirmEmailProps;
