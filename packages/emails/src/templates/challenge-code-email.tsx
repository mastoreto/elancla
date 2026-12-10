import { Hr, Section, Text } from "@react-email/components";
import { EmailHero } from "../components/email-hero";
import { NewsletterLayout } from "../components/newsletter-layout";
import { type ChallengeEmailCopy, challengeCopyFor } from "../i18n/challenge";
import { emailColors, emailStyles } from "../theme";

export interface ChallengeCodeEmailProps {
  copy: ChallengeEmailCopy["code"];
  lang: string;
  churchName: string;
  challengeName: string;
  recipientEmail: string;
  code: string;
  expiresInMinutes: number;
}

const footerStyle = { ...emailStyles.footer, margin: "0 0 8px" } as const;
const codeStyle = {
  ...emailStyles.heading,
  fontSize: "36px",
  letterSpacing: "0.3em",
  textAlign: "center",
  margin: "18px 0",
} as const;

/** The one-time code of the challenge (D-62); there is no link to click on purpose. */
export function ChallengeCodeEmail({
  copy,
  lang,
  churchName,
  challengeName,
  recipientEmail,
  code,
  expiresInMinutes,
}: ChallengeCodeEmailProps) {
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
      preview={copy.subject(code)}
    >
      <EmailHero glyph="☀" tone="gold" />
      <Section style={emailStyles.content}>
        <Text style={emailStyles.heading}>{copy.heading(challengeName)}</Text>
        <Text style={emailStyles.text}>{copy.intro}</Text>
        <Text style={codeStyle}>{code}</Text>
        <Hr style={emailStyles.rule} />
        <Text style={emailStyles.small}>
          {copy.expiry(expiresInMinutes)} {copy.ignore}
        </Text>
      </Section>
    </NewsletterLayout>
  );
}

ChallengeCodeEmail.PreviewProps = {
  copy: challengeCopyFor("es").code,
  lang: "es",
  churchName: "Iglesia El Ancla",
  challengeName: "Desafío de Verano 2027 · Génesis",
  recipientEmail: "maria@example.org",
  code: "482913",
  expiresInMinutes: 10,
} satisfies ChallengeCodeEmailProps;
