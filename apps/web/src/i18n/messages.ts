import { BIBLE_BOOK_NAMES } from '@ancla/content';
import { defaultLocale, type Locale } from './config';
import enAnnouncements from './messages/en/announcements.json';
import enBlog from './messages/en/blog.json';
import enCalendar from './messages/en/calendar.json';
import enChristmas from './messages/en/christmas.json';
import enConfession from './messages/en/confession.json';
import enContentPages from './messages/en/content-pages.json';
import enFooter from './messages/en/footer.json';
import enHome from './messages/en/home.json';
import enLanding from './messages/en/landing.json';
import enMinistries from './messages/en/ministries.json';
import enNav from './messages/en/nav.json';
import enNewsletter from './messages/en/newsletter.json';
import enNotFound from './messages/en/not-found.json';
import enPodcastsPage from './messages/en/podcasts-page.json';
import enSermonsPage from './messages/en/sermons-page.json';
import enShare from './messages/en/share.json';
import enSimplePage from './messages/en/simple-page.json';
import enSiteStatus from './messages/en/site-status.json';
import enVisit from './messages/en/visit.json';
import esAnnouncements from './messages/es/announcements.json';
import esBlog from './messages/es/blog.json';
import esCalendar from './messages/es/calendar.json';
import esChristmas from './messages/es/christmas.json';
import esConfession from './messages/es/confession.json';
import esContentPages from './messages/es/content-pages.json';
import esFooter from './messages/es/footer.json';
import esHome from './messages/es/home.json';
import esLanding from './messages/es/landing.json';
import esMinistries from './messages/es/ministries.json';
import esNav from './messages/es/nav.json';
import esNewsletter from './messages/es/newsletter.json';
import esNotFound from './messages/es/not-found.json';
import esPodcastsPage from './messages/es/podcasts-page.json';
import esSermonsPage from './messages/es/sermons-page.json';
import esShare from './messages/es/share.json';
import esSimplePage from './messages/es/simple-page.json';
import esSiteStatus from './messages/es/site-status.json';
import esVisit from './messages/es/visit.json';
import ptAnnouncements from './messages/pt/announcements.json';
import ptBlog from './messages/pt/blog.json';
import ptCalendar from './messages/pt/calendar.json';
import ptChristmas from './messages/pt/christmas.json';
import ptConfession from './messages/pt/confession.json';
import ptContentPages from './messages/pt/content-pages.json';
import ptFooter from './messages/pt/footer.json';
import ptHome from './messages/pt/home.json';
import ptLanding from './messages/pt/landing.json';
import ptMinistries from './messages/pt/ministries.json';
import ptNav from './messages/pt/nav.json';
import ptNewsletter from './messages/pt/newsletter.json';
import ptNotFound from './messages/pt/not-found.json';
import ptPodcastsPage from './messages/pt/podcasts-page.json';
import ptSermonsPage from './messages/pt/sermons-page.json';
import ptShare from './messages/pt/share.json';
import ptSimplePage from './messages/pt/simple-page.json';
import ptSiteStatus from './messages/pt/site-status.json';
import ptVisit from './messages/pt/visit.json';

export const messages = {
  es: {
    announcements: esAnnouncements,
    bibleBooks: BIBLE_BOOK_NAMES.es,
    blog: esBlog,
    calendar: esCalendar,
    christmas: esChristmas,
    confession: esConfession,
    contentPages: esContentPages,
    footer: esFooter,
    home: esHome,
    landing: esLanding,
    ministries: esMinistries,
    nav: esNav,
    newsletter: esNewsletter,
    notFound: esNotFound,
    podcastsPage: esPodcastsPage,
    sermonsPage: esSermonsPage,
    share: esShare,
    simplePage: esSimplePage,
    visit: esVisit,
    siteStatus: esSiteStatus,
  },
  pt: {
    announcements: ptAnnouncements,
    bibleBooks: BIBLE_BOOK_NAMES.pt,
    blog: ptBlog,
    calendar: ptCalendar,
    christmas: ptChristmas,
    confession: ptConfession,
    contentPages: ptContentPages,
    footer: ptFooter,
    home: ptHome,
    landing: ptLanding,
    ministries: ptMinistries,
    nav: ptNav,
    newsletter: ptNewsletter,
    notFound: ptNotFound,
    podcastsPage: ptPodcastsPage,
    sermonsPage: ptSermonsPage,
    share: ptShare,
    simplePage: ptSimplePage,
    visit: ptVisit,
    siteStatus: ptSiteStatus,
  },
  en: {
    announcements: enAnnouncements,
    bibleBooks: BIBLE_BOOK_NAMES.en,
    blog: enBlog,
    calendar: enCalendar,
    christmas: enChristmas,
    confession: enConfession,
    contentPages: enContentPages,
    footer: enFooter,
    home: enHome,
    landing: enLanding,
    ministries: enMinistries,
    nav: enNav,
    newsletter: enNewsletter,
    notFound: enNotFound,
    podcastsPage: enPodcastsPage,
    sermonsPage: enSermonsPage,
    share: enShare,
    simplePage: enSimplePage,
    visit: enVisit,
    siteStatus: enSiteStatus,
  },
} as const;

export type Messages = (typeof messages)[typeof defaultLocale];

export function getMessages(locale: Locale): Messages {
  return messages[locale] ?? messages[defaultLocale];
}
