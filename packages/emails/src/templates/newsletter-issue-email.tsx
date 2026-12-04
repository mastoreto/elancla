import type { RichTextBlock } from "@ancla/contracts";
import { Img, Link, Section, Text } from "@react-email/components";
import { NewsletterLayout } from "../components/newsletter-layout";
import { RichTextEmail } from "../components/rich-text-email";
import {
  type NewsletterEmailCopy,
  newsletterCopyFor,
} from "../i18n/newsletter";
import { emailColors, emailFonts, emailStyles } from "../theme";

/** A blog post as a card: what the reader needs to decide to click. */
export interface NewsletterIssuePost {
  title: string;
  excerpt: string;
  url: string;
  imageUrl: string | null;
  /** Category or similar, shown above the title. */
  kicker: string | null;
}

export interface NewsletterIssueEmailProps {
  copy: NewsletterEmailCopy["issue"];
  lang: string;
  churchName: string;
  subject: string;
  /** `null` for a subscriber who gave no name. */
  recipientName: string | null;
  body: readonly RichTextBlock[];
  posts: readonly NewsletterIssuePost[];
  unsubscribeUrl: string;
}

const IMAGE_WIDTH = 524;

const styles = {
  content: emailStyles.content,
  greeting: { ...emailStyles.text, fontWeight: 600, margin: "0 0 16px" },
  postsTitle: { ...emailStyles.sectionTitle, margin: "30px 0 4px" },
  card: { borderTop: `1px solid ${emailColors.line}`, padding: "20px 0 4px" },
  image: {
    borderRadius: "18px",
    display: "block",
    height: "auto",
    margin: "0 0 14px",
    width: "100%",
  },
  kicker: {
    color: emailColors.granada,
    fontSize: "11.5px",
    fontWeight: 800,
    letterSpacing: "0.1em",
    margin: "0 0 4px",
    textTransform: "uppercase",
  },
  cardTitle: {
    color: emailColors.tinta,
    fontFamily: emailFonts.display,
    fontSize: "21px",
    fontWeight: 600,
    lineHeight: "1.2",
    margin: "0 0 8px",
    textDecoration: "none",
  },
  excerpt: { ...emailStyles.text, margin: "0 0 12px" },
  more: { color: emailColors.granada, fontSize: "14px", fontWeight: 700 },
  footerLine: { ...emailStyles.footer, margin: "0 0 8px" },
  footerLink: { color: emailColors.tintaSuave, textDecoration: "underline" },
} as const;

function PostCard({
  post,
  readMore,
}: {
  post: NewsletterIssuePost;
  readMore: string;
}) {
  return (
    <Section style={styles.card}>
      {post.imageUrl ? (
        <Link href={post.url}>
          <Img
            alt={post.title}
            src={post.imageUrl}
            style={styles.image}
            width={IMAGE_WIDTH}
          />
        </Link>
      ) : null}
      {post.kicker ? <Text style={styles.kicker}>{post.kicker}</Text> : null}
      <Text style={styles.cardTitle}>
        <Link href={post.url} style={styles.cardTitle}>
          {post.title}
        </Link>
      </Text>
      <Text style={styles.excerpt}>{post.excerpt}</Text>
      <Link href={post.url} style={styles.more}>
        {readMore} →
      </Link>
    </Section>
  );
}

export function NewsletterIssueEmail({
  copy,
  lang,
  churchName,
  subject,
  recipientName,
  body,
  posts,
  unsubscribeUrl,
}: NewsletterIssueEmailProps) {
  return (
    <NewsletterLayout
      churchName={churchName}
      footer={
        <>
          <Text style={styles.footerLine}>{copy.reason(churchName)}</Text>
          <Text style={styles.footerLine}>
            <Link href={unsubscribeUrl} style={styles.footerLink}>
              {copy.unsubscribe}
            </Link>
          </Text>
        </>
      }
      lang={lang}
      preview={subject}
    >
      <Section style={styles.content}>
        <Text style={styles.greeting}>
          {recipientName
            ? copy.greeting(recipientName)
            : copy.greetingAnonymous}
        </Text>
        <RichTextEmail content={body} />
        {posts.length > 0 ? (
          <>
            <Text style={styles.postsTitle}>{copy.postsTitle}</Text>
            {posts.map((post) => (
              <PostCard key={post.url} post={post} readMore={copy.readMore} />
            ))}
          </>
        ) : null}
      </Section>
    </NewsletterLayout>
  );
}

NewsletterIssueEmail.PreviewProps = {
  copy: newsletterCopyFor("es").issue,
  lang: "es",
  churchName: "Iglesia El Ancla",
  subject: "Novedades de diciembre",
  recipientName: "María",
  body: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Estas son las novedades del mes." }],
    },
  ],
  posts: [
    {
      title: "Una esperanza que ancla",
      excerpt: "Una reflexión para empezar el año con calma.",
      url: "https://elancla.org/blog/2026/12/01/una-esperanza",
      imageUrl: null,
      kicker: "Reflexión",
    },
  ],
  unsubscribeUrl: "https://elancla.org/newsletter/baja?token=abc",
} satisfies NewsletterIssueEmailProps;
