export { EmailLayout } from "./components/email-layout";
export { NewsletterLayout } from "./components/newsletter-layout";
export { RichTextEmail } from "./components/rich-text-email";
export {
  CHALLENGE_EMAIL_LOCALES,
  type ChallengeEmailCopy,
  challengeCopyFor,
} from "./i18n/challenge";
export {
  NEWSLETTER_EMAIL_LOCALES,
  type NewsletterEmailCopy,
  type NewsletterEmailLocale,
  newsletterCopyFor,
} from "./i18n/newsletter";
export {
  type CalendarReminderInput,
  type ChallengeCodeInput,
  type EditorialNoticeInput,
  type EditorialNoticeVariant,
  type NewsletterConfirmInput,
  type NewsletterIssueInput,
  type RenderedEmail,
  renderCalendarReminderEmail,
  renderChallengeCodeEmail,
  renderEditorialNoticeEmail,
  renderInvitationEmail,
  renderNewsletterConfirmEmail,
  renderNewsletterIssueEmail,
  renderPasswordResetEmail,
} from "./renderEmail";
export {
  ChallengeCodeEmail,
  type ChallengeCodeEmailProps,
} from "./templates/challenge-code-email";
export {
  InvitationEmail,
  type InvitationEmailProps,
} from "./templates/invitation-email";
export {
  NewsletterConfirmEmail,
  type NewsletterConfirmEmailProps,
} from "./templates/newsletter-confirm-email";
export {
  NewsletterIssueEmail,
  type NewsletterIssueEmailProps,
  type NewsletterIssuePost,
} from "./templates/newsletter-issue-email";
export {
  NoticeEmail,
  type NoticeEmailProps,
  type NoticeItem,
  noticeVariants,
} from "./templates/notice-email";
export {
  PasswordResetEmail,
  type PasswordResetEmailProps,
} from "./templates/password-reset-email";
