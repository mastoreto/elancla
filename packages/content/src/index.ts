// @ancla/content — dominio de contenido compartido (el CMS custom como librería).
// Cliente de la API pública + renderers. el ancla (web) lee; iEkklesia (admin) escribe.

// Re-exported so the web can use these contract constants (reserved routes, the newsletter consent
// version, the privacy page slug) without depending on contracts.
export {
  NEWSLETTER_CONSENT_VERSION,
  PRIVACY_PAGE_SLUG,
  RESERVED_ROOT_SLUGS,
} from "@ancla/contracts";
export {
  type AnnouncementsLoader,
  type AnnouncementsLoaderOptions,
  createAnnouncementsLoader,
  getAnnouncements,
  type PublicAnnouncement,
  type PublicAnnouncementButton,
  type PublicAnnouncements,
} from "./announcements";
export {
  BIBLE_BOOK_NAMES,
  BIBLE_VERSION_IDS,
  BIBLE_VERSIONS,
  type BibleVersion,
  bibleBookName,
  challengeChapters,
  DEFAULT_BIBLE_VERSION,
  formatPassage,
  formatPassageIn,
  isBibleVersion,
  type PassageParts,
  usfmChapter,
} from "./bibleBooks";
export {
  type BibleBlock,
  type BibleBlockKind,
  type BibleChapterDto,
  type BibleSpan,
  fetchBibleChapter,
  parseYouVersionChapter,
} from "./bibleText";
export {
  type BlogIndexLoader,
  type BlogLoaderOptions,
  createBlogIndexLoader,
  createPostLoader,
  createPostViewRecorder,
  getBlogIndex,
  getPost,
  type PostLoader,
  type PostViewRecorder,
  type PublicBlogCover,
  type PublicBlogIndex,
  type PublicPost,
  type PublicPostAuthor,
  type PublicPostSummary,
  type PublicSeries,
  recordPostView,
} from "./blog";
export { type CachedLoaderOptions, createCachedLoader } from "./cachedLoader";
export {
  type CalendarLoader,
  type CalendarLoaderOptions,
  createCalendarLoader,
  getCalendar,
  type PublicCalendar,
} from "./calendar";
export {
  type ChallengeLoader,
  type ChallengeLoaderOptions,
  createChallengeLoader,
  createDevotionalLoader,
  type DevotionalLoader,
  emptyChallenge,
  getChallenge,
  getDevotional,
  type PublicChallenge,
  type PublicChallengeEdition,
  type PublicDevotional,
  type PublicDevotionalSummary,
} from "./challenge";
export {
  createMinistriesLoader,
  createMinistryLoader,
  getMinistries,
  getMinistry,
  type MinistriesLoader,
  type MinistriesLoaderOptions,
  type MinistryLoader,
  type PublicLandingEntry,
  type PublicMinistries,
  type PublicMinistry,
  type PublicMinistryLeader,
  type PublicMinistrySummary,
} from "./ministries";
export {
  confirmNewsletter,
  createNewsletterActions,
  type NewsletterActions,
  type SubscribeNewsletterBody,
  type SubscribeOutcome,
  subscribeNewsletter,
  type TokenOutcome,
  unsubscribeNewsletter,
} from "./newsletter";
export {
  createPageLoader,
  createPagesLoader,
  getPage,
  getPages,
  type PageLoader,
  type PagesLoader,
  type PagesLoaderOptions,
  type PublicPage,
  type PublicPageSummary,
} from "./pages";
export {
  createPeopleLoader,
  getPeople,
  type PeopleLoader,
  type PeopleLoaderOptions,
  type PublicPerson,
} from "./people";
export {
  createPodcastIndexLoader,
  createPodcastShowLoader,
  getPodcastShow,
  getPodcasts,
  type PodcastIndexLoader,
  type PodcastLoaderOptions,
  type PodcastShowLoader,
  type PublicPodcastCover,
  type PublicPodcastEpisode,
  type PublicPodcastHost,
  type PublicPodcastIndex,
  type PublicPodcastLink,
  type PublicPodcastShow,
  type PublicPodcastShowSummary,
} from "./podcasts";
export {
  checkPreview,
  createPreviewActions,
  grantPreview,
  type PreviewActions,
  type PreviewGrant,
} from "./preview";
export {
  createPublicClient,
  PublicApiError,
  type PublicClient,
} from "./publicClient";
export { renderBlogBody, renderRichText } from "./richText";
export {
  createLiveLoader,
  createSermonIndexLoader,
  createSermonLoader,
  getLive,
  getSermon,
  getSermons,
  type LiveLoader,
  type PublicLive,
  type PublicSermon,
  type PublicSermonAttachment,
  type PublicSermonBookCount,
  type PublicSermonCover,
  type PublicSermonIndex,
  type PublicSermonPassage,
  type PublicSermonPreacher,
  type PublicSermonPreacherCount,
  type PublicSermonSeries,
  type PublicSermonSeriesRef,
  type PublicSermonSummary,
  type SermonIndexLoader,
  type SermonLoader,
  type SermonLoaderOptions,
} from "./sermons";
export * from "./site";
export {
  createVisitLoader,
  getVisit,
  type VisitContent,
  type VisitLoader,
  type VisitLoaderOptions,
} from "./visit";
