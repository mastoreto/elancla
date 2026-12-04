import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";
import { emailColors, emailFonts, emailStyles } from "../theme";

interface NewsletterLayoutProps {
  /** The `lang` of the document. */
  lang: string;
  preview: string;
  churchName: string;
  /** Why the person gets the email, then the links the footer carries (unsubscribe...). */
  footer: ReactNode;
  children: ReactNode;
}

const churchNameStyle = {
  color: emailColors.tinta,
  fontFamily: emailFonts.display,
  fontSize: "20px",
  fontWeight: 600,
  margin: 0,
  textAlign: "center",
} as const;

/**
 * 600 px single column for what the church sends to its readers. Unlike `EmailLayout` it does not
 * carry the iEkklesia signature: the sender is the church, and the language is the reader's.
 */
export function NewsletterLayout({
  lang,
  preview,
  churchName,
  footer,
  children,
}: NewsletterLayoutProps) {
  return (
    <Html lang={lang}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={{ padding: "6px 0 22px" }}>
            <Text style={churchNameStyle}>{churchName}</Text>
          </Section>
          <Section style={emailStyles.card}>{children}</Section>
          <Section style={{ padding: "22px 20px 6px" }}>{footer}</Section>
        </Container>
      </Body>
    </Html>
  );
}
