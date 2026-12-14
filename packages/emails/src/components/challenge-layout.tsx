import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";
import { challengeEmailFont, challengeEmailColors as colors } from "../theme";

interface ChallengeLayoutProps {
  lang: string;
  preview: string;
  /** Origin of the challenge site; the wordmark image is served from it. Empty: a text wordmark. */
  siteUrl: string;
  wordmarkAlt: string;
  churchName: string;
  footer: ReactNode;
  children: ReactNode;
}

const WORDMARK_PATH = "/images/email-wordmark.png";
// The PNG is drawn at 2× for sharp screens.
const WORDMARK_WIDTH = 150;
const WORDMARK_HEIGHT = 62;

const styles = {
  body: {
    backgroundColor: colors.paper,
    fontFamily: challengeEmailFont,
    color: colors.ink,
    margin: 0,
    padding: "24px 0",
  },
  container: {
    maxWidth: "560px",
    width: "100%",
    margin: "0 auto",
    padding: "0 16px",
  },
  band: {
    backgroundColor: colors.sky,
    borderRadius: "28px 28px 0 0",
    padding: "26px 28px 22px",
  },
  textWordmark: {
    fontFamily: challengeEmailFont,
    fontSize: "26px",
    fontWeight: 800,
    color: colors.ink,
    margin: 0,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: "0 0 28px 28px",
    padding: "28px 28px 30px",
  },
  church: {
    fontSize: "13px",
    fontWeight: 700,
    color: colors.ink,
    textAlign: "center",
    margin: "22px 0 6px",
  },
} as const;

/** The summer challenge's emails: sky band with its wordmark, cream page, white card. */
export function ChallengeLayout({
  lang,
  preview,
  siteUrl,
  wordmarkAlt,
  churchName,
  footer,
  children,
}: ChallengeLayoutProps) {
  return (
    <Html lang={lang}>
      <Head>
        {/* Apple Mail and iOS load it; Gmail falls back to Arial. */}
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.band}>
            {siteUrl ? (
              <Img
                alt={wordmarkAlt}
                height={WORDMARK_HEIGHT}
                src={`${siteUrl.replace(/\/+$/, "")}${WORDMARK_PATH}`}
                width={WORDMARK_WIDTH}
              />
            ) : (
              <Text style={styles.textWordmark}>{wordmarkAlt}</Text>
            )}
          </Section>
          <Section style={styles.card}>{children}</Section>
          {churchName ? <Text style={styles.church}>{churchName}</Text> : null}
          <Section style={{ padding: "0 12px" }}>{footer}</Section>
        </Container>
      </Body>
    </Html>
  );
}
