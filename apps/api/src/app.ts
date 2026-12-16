import { createAuthRouter } from "./core/auth";
import { createApp, createRouter } from "./core/createApp";
import { openApiConfig } from "./core/openapi";
import { announcementsRoutes } from "./modules/announcements";
import { auditRoutes } from "./modules/audit";
import { blogInternalRoutes, blogRoutes } from "./modules/blog";
import {
  activitiesRoutes,
  calendarInternalRoutes,
  eventsRoutes,
  exceptionsRoutes,
  placesRoutes,
  remindersRoutes,
  scheduleSetsRoutes,
  yearsRoutes,
} from "./modules/calendar";
import { challengeOpenQuestionsRoutes } from "./modules/challengeOpenQuestions";
import {
  challengeChurchesCrmRoutes,
  challengeChurchesRoutes,
  challengeOpenReviewRoutes,
  challengeParticipantsCrmRoutes,
  challengeParticipantsInternalRoutes,
  challengeParticipantsPublicRoutes,
} from "./modules/challengeParticipants";
import {
  challengeQuestionBankInternalRoutes,
  challengeQuestionBankRoutes,
} from "./modules/challengeQuestionBank";
import { challengesRoutes } from "./modules/challenges";
import { editorialRoutes } from "./modules/editorial";
import { healthRoutes } from "./modules/health";
import { invitationsRoutes } from "./modules/identity/invitations";
import { rolesRoutes } from "./modules/identity/roles";
import { usersRoutes } from "./modules/identity/users";
import { meRoutes } from "./modules/me";
import { mediaInternalRoutes, mediaRoutes } from "./modules/media";
import {
  ministriesRoutes,
  ministryCategoriesRoutes,
  ministryContentRoutes,
} from "./modules/ministries";
import {
  newsletterInternalRoutes,
  newsletterIssuesRoutes,
  newsletterSubscribersRoutes,
} from "./modules/newsletter";
import { pagesRoutes } from "./modules/pages";
import { peopleRoutes } from "./modules/people";
import { podcastEpisodesRoutes, podcastShowsRoutes } from "./modules/podcasts";
import { publicRoutes } from "./modules/public";
import {
  platformsInternalRoutes,
  platformsRoutes,
  sermonSeriesRoutes,
  sermonsRoutes,
} from "./modules/sermons";
import { siteRoutes } from "./modules/site";
import { siteKeysRoutes } from "./modules/siteKeys";
import {
  treasuryAccountsRoutes,
  treasuryBalancesRoutes,
  treasuryBanksRoutes,
  treasuryCategoriesRoutes,
  treasuryFundsRoutes,
  treasuryMovementsRoutes,
  treasuryPeriodsRoutes,
  treasuryPrintablesRoutes,
  treasuryRetentionRoutes,
  treasurySettingsRoutes,
} from "./modules/treasury";
import { visitRoutes } from "./modules/visit";

/**
 * Module routes without the `/api` prefix: this is what the typed client mirrors. The public API
 * is mounted next to them but kept out of `AppType`: it has its own contract (`public-v1.json`),
 * and the CRM never calls it. With it inside, `hc<AppType>` hits TypeScript's instantiation depth
 * limit ("excessively deep") once the private routes grew past the ministries.
 */
const routes = createRouter()
  .route("/", healthRoutes)
  .route("/", meRoutes)
  .route("/", invitationsRoutes)
  .route("/", rolesRoutes)
  .route("/", usersRoutes)
  .route("/", ministriesRoutes)
  .route("/", ministryContentRoutes)
  .route("/", ministryCategoriesRoutes)
  .route("/", auditRoutes)
  .route("/", mediaRoutes)
  .route("/", mediaInternalRoutes)
  .route("/", blogInternalRoutes)
  .route("/", siteKeysRoutes)
  .route("/", siteRoutes)
  .route("/", peopleRoutes)
  .route("/", visitRoutes)
  .route("/", pagesRoutes)
  .route("/", blogRoutes)
  .route("/", editorialRoutes);

/**
 * The calendar routes have their own type for the same reason: chained into `routes` they push
 * `hc<AppType>` over the instantiation depth limit. The CRM calendar pages use
 * `hc<CalendarAppType>`.
 */
const calendarRoutes = createRouter()
  .route("/", scheduleSetsRoutes)
  .route("/", activitiesRoutes)
  .route("/", exceptionsRoutes)
  .route("/", placesRoutes)
  .route("/", eventsRoutes)
  .route("/", yearsRoutes)
  .route("/", remindersRoutes)
  .route("/", calendarInternalRoutes);

/**
 * The sermon routes have their own type for the same reason as the calendar: chained into
 * `routes` they push `hc<AppType>` over the instantiation depth limit. The CRM sermon pages use
 * `hc<SermonsAppType>`.
 */
const sermonRoutes = createRouter()
  .route("/", sermonsRoutes)
  .route("/", sermonSeriesRoutes)
  .route("/", platformsRoutes)
  .route("/", platformsInternalRoutes);

/**
 * The podcast routes have their own type for the same reason: chained into `routes` they push
 * `hc<AppType>` over the instantiation depth limit. The CRM podcast pages use
 * `hc<PodcastsAppType>`.
 */
const podcastRoutes = createRouter()
  .route("/", podcastShowsRoutes)
  .route("/", podcastEpisodesRoutes);

/**
 * The newsletter routes have their own type for the same reason: chained into `routes` they push
 * `hc<AppType>` over the instantiation depth limit. The CRM newsletter pages use
 * `hc<NewsletterAppType>`. Its public routes live in the public API (`/public/v1`).
 */
const newsletterRoutes = createRouter()
  .route("/", newsletterSubscribersRoutes)
  .route("/", newsletterIssuesRoutes)
  .route("/", newsletterInternalRoutes);

/**
 * The announcement routes have their own type for the same reason: chained into `routes` they
 * push `hc<AppType>` over the instantiation depth limit. The CRM announcement pages use
 * `hc<AnnouncementsAppType>`.
 */
const announcementRoutes = createRouter().route("/", announcementsRoutes);

/**
 * The summer challenge routes (D-61) have their own type for the same reason: chained into
 * `routes` they push `hc<AppType>` over the instantiation depth limit. The CRM challenge pages use
 * `hc<ChallengesAppType>`.
 */
const challengeRoutes = createRouter()
  .route("/", challengesRoutes)
  .route("/", challengeParticipantsCrmRoutes)
  .route("/", challengeParticipantsInternalRoutes);

/**
 * The question bank routes (plan 1.14) have their own type for the same reason. The CRM talks to
 * them with `hc<ChallengeQuestionsAppType>`.
 */
const challengeQuestionRoutes = createRouter()
  .route("/", challengeQuestionBankRoutes)
  .route("/", challengeQuestionBankInternalRoutes);

/**
 * The treasury routes (phase 2.1) have their own type for the same reason: chained into `routes`
 * they push `hc<AppType>` over the instantiation depth limit. The CRM treasury pages use
 * `hc<TreasuryAppType>`.
 */
const treasuryRoutes = createRouter()
  .route("/", treasurySettingsRoutes)
  .route("/", treasuryBanksRoutes)
  .route("/", treasuryAccountsRoutes)
  .route("/", treasuryFundsRoutes)
  .route("/", treasuryCategoriesRoutes)
  .route("/", treasuryMovementsRoutes)
  .route("/", treasuryBalancesRoutes);

/**
 * Month closes, the fiscal-year close and the retention purge (phase 2.1) are one type further: with
 * them chained into `treasuryRoutes` the client type goes over the instantiation depth limit again.
 * The CRM talks to them with `hc<TreasuryPeriodsAppType>`.
 */
const treasuryPeriodRoutes = createRouter()
  .route("/", treasuryPeriodsRoutes)
  .route("/", treasuryRetentionRoutes);

/**
 * The printable data of the treasury (the book, the cash voucher, the pending documents; D-69, D-17):
 * the same depth limit gives it its own type, `hc<TreasuryPrintablesAppType>`. It is mounted before
 * `treasuryRoutes`: `/treasury/movements/pending-documents` must match before `/treasury/movements/{id}`.
 */
const treasuryPrintableRoutes = createRouter().route(
  "/",
  treasuryPrintablesRoutes,
);

/**
 * The open question routes (plan 1.16) have their own type for the same reason. The CRM talks to
 * them with `hc<ChallengeOpenQuestionsAppType>`.
 */
const challengeOpenRoutes = createRouter()
  .route("/", challengeOpenQuestionsRoutes)
  .route("/", challengeOpenReviewRoutes);

/**
 * The churches of the challenge (plan 1.15) for the CRM, with their own type for the same reason.
 * The CRM talks to them with `hc<ChallengeChurchesAppType>`.
 */
const challengeChurchRoutes = createRouter().route(
  "/",
  challengeChurchesCrmRoutes,
);

// Better Auth is mounted next to the typed routes but kept out of `AppType`: it has its own client.
export const app = createApp()
  .route("/", routes)
  .route("/", calendarRoutes)
  .route("/", sermonRoutes)
  .route("/", podcastRoutes)
  .route("/", announcementRoutes)
  .route("/public/v1", publicRoutes)
  .route("/", createAuthRouter());

// Mounted apart (not chained): one more chained router makes `handle(app)` in the CRM hit TypeScript's
// instantiation depth limit. The CRM talks to it through `hc<NewsletterAppType>`, not through `app`.
app.route("/", newsletterRoutes);
app.route("/", challengeRoutes);
app.route("/", treasuryPrintableRoutes);
app.route("/", treasuryRoutes);
app.route("/", treasuryPeriodRoutes);
app.route("/", challengeQuestionRoutes);
app.route("/", challengeOpenRoutes);
app.route("/", challengeChurchRoutes);
// The challenge participant API (D-62, D-63), public like `/public/v1` but mounted apart for the
// same depth limit; the challenge site calls it with plain fetch.
app.route("/public/v1", challengeParticipantsPublicRoutes);
// Churches and the in-app administration of the challenge (plan 1.15): same API, mounted apart.
app.route("/public/v1", challengeChurchesRoutes);

// ponytail: the private contract is never published; the endpoint only exists outside production.
if (process.env.NODE_ENV !== "production") {
  app.doc31("/openapi.json", openApiConfig);
}

export type AppType = typeof routes;
export type CalendarAppType = typeof calendarRoutes;
export type SermonsAppType = typeof sermonRoutes;
export type PodcastsAppType = typeof podcastRoutes;
export type ChallengeQuestionsAppType = typeof challengeQuestionRoutes;
export type ChallengeOpenQuestionsAppType = typeof challengeOpenRoutes;
export type AnnouncementsAppType = typeof announcementRoutes;
export type NewsletterAppType = typeof newsletterRoutes;
export type ChallengesAppType = typeof challengeRoutes;
export type TreasuryAppType = typeof treasuryRoutes;
export type TreasuryPeriodsAppType = typeof treasuryPeriodRoutes;
export type TreasuryPrintablesAppType = typeof treasuryPrintableRoutes;
export type ChallengeChurchesAppType = typeof challengeChurchRoutes;
