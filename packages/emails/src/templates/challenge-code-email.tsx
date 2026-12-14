import { Section, Text } from "@react-email/components";
import { ChallengeLayout } from "../components/challenge-layout";
import { type ChallengeEmailCopy, challengeCopyFor } from "../i18n/challenge";
import { challengeEmailFont, challengeEmailColors as colors } from "../theme";

export interface ChallengeCodeEmailProps {
  copy: ChallengeEmailCopy["code"];
  lang: string;
  churchName: string;
  challengeName: string;
  /** Origin of the challenge site (the wordmark image); empty draws a text wordmark. */
  siteUrl: string;
  recipientEmail: string;
  code: string;
  expiresInMinutes: number;
}

const styles = {
  heading: {
    fontFamily: challengeEmailFont,
    fontSize: "24px",
    fontWeight: 800,
    lineHeight: "1.2",
    color: colors.ink,
    margin: "0 0 12px",
  },
  text: {
    fontFamily: challengeEmailFont,
    fontSize: "16px",
    lineHeight: "1.5",
    color: colors.ink,
    margin: "0 0 18px",
  },
  codeBox: {
    backgroundColor: colors.sunTint,
    borderRadius: "20px",
    padding: "18px 12px",
    margin: "0 0 18px",
  },
  code: {
    fontFamily: challengeEmailFont,
    fontSize: "40px",
    fontWeight: 800,
    letterSpacing: "0.28em",
    color: colors.ink,
    textAlign: "center",
    margin: 0,
  },
  small: {
    fontFamily: challengeEmailFont,
    fontSize: "14px",
    lineHeight: "1.5",
    color: colors.bark,
    margin: 0,
  },
  footer: {
    fontFamily: challengeEmailFont,
    fontSize: "12px",
    lineHeight: "1.5",
    color: colors.bark,
    textAlign: "center",
    margin: "0 0 8px",
  },
} as const;

/** The one-time code of the challenge (D-62); there is no link to click on purpose. */
export function ChallengeCodeEmail({
  copy,
  lang,
  churchName,
  challengeName,
  siteUrl,
  recipientEmail,
  code,
  expiresInMinutes,
}: ChallengeCodeEmailProps) {
  return (
    <ChallengeLayout
      churchName={churchName}
      footer={
        <Text style={styles.footer}>
          {copy.reason} <b style={{ color: colors.ink }}>{recipientEmail}</b>
        </Text>
      }
      lang={lang}
      preview={copy.subject(code)}
      siteUrl={siteUrl}
      wordmarkAlt={copy.wordmark}
    >
      <Text style={styles.heading}>{copy.heading(challengeName)}</Text>
      <Text style={styles.text}>{copy.intro}</Text>
      <Section style={styles.codeBox}>
        <Text style={styles.code}>{code}</Text>
      </Section>
      <Text style={styles.small}>
        {copy.expiry(expiresInMinutes)} {copy.ignore}
      </Text>
    </ChallengeLayout>
  );
}

ChallengeCodeEmail.PreviewProps = {
  copy: challengeCopyFor("es").code,
  lang: "es",
  churchName: "Iglesia El Ancla",
  challengeName: "el Desafío de verano",
  siteUrl: "https://desafio.elancla.uy",
  recipientEmail: "maria@example.org",
  code: "482913",
  expiresInMinutes: 10,
} satisfies ChallengeCodeEmailProps;
