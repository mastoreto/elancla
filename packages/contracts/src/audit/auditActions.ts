/**
 * Every event the audit trail can hold. Reference an action only through `AUDIT_ACTIONS`
 * (`AUDIT_ACTIONS.role.created`), never by writing its string.
 */
export const AUDIT_ACTIONS = {
  auth: {
    loginSucceeded: "auth.login.succeeded",
    loginFailed: "auth.login.failed",
    /** Right password, second factor still pending (no session yet). */
    loginTwoFactorRequired: "auth.login.twoFactorRequired",
    twoFactorVerified: "auth.twoFactor.verified",
    twoFactorFailed: "auth.twoFactor.failed",
    twoFactorEnabled: "auth.twoFactor.enabled",
    twoFactorDisabled: "auth.twoFactor.disabled",
    backupCodeUsed: "auth.backupCode.used",
    backupCodeFailed: "auth.backupCode.failed",
    passwordResetRequested: "auth.password.reset.requested",
    passwordResetCompleted: "auth.password.reset.completed",
    passwordChanged: "auth.password.changed",
    passwordCreated: "auth.password.created",
    accountLinked: "auth.account.linked",
  },
  permission: { denied: "permission.denied" },
  role: {
    created: "role.created",
    updated: "role.updated",
    deleted: "role.deleted",
  },
  user: {
    rolesChanged: "user.roles.changed",
    ministriesChanged: "user.ministries.changed",
  },
  invitation: {
    created: "invitation.created",
    resent: "invitation.resent",
    revoked: "invitation.revoked",
    accepted: "invitation.accepted",
  },
  siteApiKey: {
    created: "siteApiKey.created",
    revoked: "siteApiKey.revoked",
  },
  editorial: {
    draftSaved: "editorial.draftSaved",
    submitted: "editorial.submitted",
    published: "editorial.published",
    approved: "editorial.approved",
    changesRequested: "editorial.changesRequested",
    paused: "editorial.paused",
    resumed: "editorial.resumed",
    settingsUpdated: "editorial.settingsUpdated",
  },
  site: { settingsUpdated: "site.settingsUpdated", updated: "site.updated" },
  personProfile: {
    created: "personProfile.created",
    updated: "personProfile.updated",
    deleted: "personProfile.deleted",
  },
  visit: { updated: "visit.updated" },
  simplePage: { created: "simplePage.created" },
  post: { created: "post.created", deleted: "post.deleted" },
  category: {
    created: "category.created",
    updated: "category.updated",
    deleted: "category.deleted",
  },
  ministry: {
    created: "ministry.created",
    settingsUpdated: "ministry.settingsUpdated",
    leadersUpdated: "ministry.leadersUpdated",
    landingUpdated: "ministry.landingUpdated",
  },
  ministryCategory: {
    created: "ministryCategory.created",
    updated: "ministryCategory.updated",
    deleted: "ministryCategory.deleted",
  },
  scheduleSet: {
    created: "scheduleSet.created",
    updated: "scheduleSet.updated",
    deleted: "scheduleSet.deleted",
  },
  recurringActivity: {
    created: "recurringActivity.created",
    updated: "recurringActivity.updated",
    deleted: "recurringActivity.deleted",
  },
  scheduleException: {
    created: "scheduleException.created",
    updated: "scheduleException.updated",
    deleted: "scheduleException.deleted",
  },
  place: {
    created: "place.created",
    updated: "place.updated",
    deleted: "place.deleted",
  },
  event: {
    created: "event.created",
    settingsUpdated: "event.settingsUpdated",
    deleted: "event.deleted",
  },
  calendarYear: {
    created: "calendarYear.created",
    published: "calendarYear.published",
    copied: "calendarYear.copied",
  },
  activityReview: { confirmed: "activityReview.confirmed" },
  calendarReminder: {
    settingsUpdated: "calendarReminder.settingsUpdated",
    sent: "calendarReminder.sent",
  },
  sermon: {
    created: "sermon.created",
    imported: "sermon.imported",
    deleted: "sermon.deleted",
    platformRefreshed: "sermon.platformRefreshed",
  },
  sermonSeries: {
    created: "sermonSeries.created",
    updated: "sermonSeries.updated",
    deleted: "sermonSeries.deleted",
    imported: "sermonSeries.imported",
  },
  podcastShow: {
    created: "podcastShow.created",
    updated: "podcastShow.updated",
    deleted: "podcastShow.deleted",
  },
  podcastEpisode: {
    created: "podcastEpisode.created",
    deleted: "podcastEpisode.deleted",
    linksUpdated: "podcastEpisode.linksUpdated",
  },
  challengeEdition: {
    created: "challengeEdition.created",
    updated: "challengeEdition.updated",
    deleted: "challengeEdition.deleted",
    activated: "challengeEdition.activated",
    deactivated: "challengeEdition.deactivated",
    extended: "challengeEdition.extended",
  },
  challengeDevotional: {
    created: "challengeDevotional.created",
    deleted: "challengeDevotional.deleted",
    imported: "challengeDevotional.imported",
  },
  challengeQuestion: {
    generated: "challengeQuestion.generated",
    updated: "challengeQuestion.updated",
    statusChanged: "challengeQuestion.statusChanged",
    levelApproved: "challengeQuestion.levelApproved",
    batchSubmitted: "challengeQuestion.batchSubmitted",
    batchCollected: "challengeQuestion.batchCollected",
    guideUpdated: "challengeQuestion.guideUpdated",
  },
  challengeOpenQuestion: {
    created: "challengeOpenQuestion.created",
    proposed: "challengeOpenQuestion.proposed",
    updated: "challengeOpenQuestion.updated",
    statusChanged: "challengeOpenQuestion.statusChanged",
    settingsUpdated: "challengeOpenQuestion.settingsUpdated",
    answerReviewed: "challengeOpenAnswer.reviewed",
  },
  challengeParticipant: {
    emailVerified: "challengeParticipant.emailVerified",
    signedIn: "challengeParticipant.signedIn",
    deleted: "challengeParticipant.deleted",
    listed: "challengeParticipant.listed",
  },
  challengeChurch: {
    created: "challengeChurch.created",
    updated: "challengeChurch.updated",
    codeRegenerated: "challengeChurch.codeRegenerated",
    adminAdded: "challengeChurch.adminAdded",
    adminRemoved: "challengeChurch.adminRemoved",
    penaltyForgiven: "challengeChurch.penaltyForgiven",
    fairPlayUpdated: "challengeChurch.fairPlayUpdated",
  },
  announcement: {
    created: "announcement.created",
    deleted: "announcement.deleted",
  },
  newsletterSubscriber: {
    subscribed: "newsletterSubscriber.subscribed",
    confirmed: "newsletterSubscriber.confirmed",
    unsubscribed: "newsletterSubscriber.unsubscribed",
    deleted: "newsletterSubscriber.deleted",
  },
  newsletterIssue: {
    created: "newsletterIssue.created",
    updated: "newsletterIssue.updated",
    deleted: "newsletterIssue.deleted",
    testSent: "newsletterIssue.testSent",
    sendStarted: "newsletterIssue.sendStarted",
    sent: "newsletterIssue.sent",
  },
  series: {
    created: "series.created",
    updated: "series.updated",
    deleted: "series.deleted",
  },
  treasurySettings: { updated: "treasurySettings.updated" },
  treasuryLegal: { updated: "treasuryLegal.updated" },
  treasuryCurrencies: { updated: "treasuryCurrencies.updated" },
  bank: { created: "bank.created" },
  treasuryAccount: {
    created: "treasuryAccount.created",
    updated: "treasuryAccount.updated",
    archived: "treasuryAccount.archived",
    unarchived: "treasuryAccount.unarchived",
  },
  fund: {
    created: "fund.created",
    updated: "fund.updated",
    archived: "fund.archived",
    unarchived: "fund.unarchived",
  },
  treasuryCategory: {
    created: "treasuryCategory.created",
    updated: "treasuryCategory.updated",
    archived: "treasuryCategory.archived",
    unarchived: "treasuryCategory.unarchived",
    reordered: "treasuryCategory.reordered",
  },
  movement: {
    created: "movement.created",
    updated: "movement.updated",
    /** An entry was cancelled: with a counter-entry when it had counted, without one while pending. */
    voided: "movement.voided",
    /** A board member voted on a pending expense. */
    voteCast: "movement.vote.cast",
    /** The vote that reached the quorum: the expense now counts. */
    approved: "movement.approved",
    /** The votes against reached the quorum: the expense never counts. */
    rejected: "movement.rejected",
    attachmentAdded: "movement.attachment.added",
    /** Someone read the comment of a confidential designated offering (D-44). */
    confidentialNoteRead: "movement.confidentialNote.read",
  },
  period: {
    /** A month of the books was closed (D-46); the cash left and the pending deposit go with it. */
    closed: "period.closed",
    /** A closed month was opened again, with its reason. */
    reopened: "period.reopened",
  },
  /** The assembly approved the balance of the year (D-69): final. */
  fiscalYear: { closed: "fiscalYear.closed" },
  /** Entries older than the retention period were erased (D-69). */
  treasuryRetention: { purged: "treasuryRetention.purged" },
  /** A report was extracted to print or download: what, with which parameters, how many rows (D-17). */
  report: { exported: "report.exported" },
  media: {
    uploadRequested: "media.upload.requested",
    finalized: "media.finalized",
    /** The bytes failed verification (type, size): object and row were deleted. */
    rejected: "media.rejected",
    downloadIssued: "media.download.issued",
    /** A stale pending upload removed by the cron job. */
    purged: "media.purged",
  },
} as const;

type ActionGroups = typeof AUDIT_ACTIONS;
export type AuditAction = {
  [Group in keyof ActionGroups]: ActionGroups[Group][keyof ActionGroups[Group]];
}[keyof ActionGroups];

export const AUDIT_OUTCOMES = ["success", "denied", "failure"] as const;
export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];
