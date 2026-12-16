import type {
  ChallengeReminderSettings,
  AddAdminBody,
  AdminContextDto,
  AdminMembersDto,
  AdminPenaltiesDto,
  AdminRankingDto,
  ChurchMeDto,
  ChurchPreviewDto,
  CreateChurchBody,
  FairPlaySettingsDto,
  ParticipantMeDto,
  ParticipantProgressDto,
  PublicChallengeRankingDto,
  QuizAttemptDto,
  QuizLeaveDto,
} from '@ancla/contracts';

/*
 * The site's own participant endpoints (the BFF, D-63) as the page scripts use them. The device
 * token never reaches the scripts: it lives in an HttpOnly cookie.
 */

const BASE = '/api/challenge';

export class ChallengeApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null
  ) {
    super(`Challenge API ${status}${code ? ` (${code})` : ''}`);
  }
}

async function call<T>(
  method: string,
  path: string,
  options: { locale?: string; body?: unknown } = {}
): Promise<T | null> {
  const query = options.locale
    ? `?locale=${encodeURIComponent(options.locale)}`
    : '';
  const response = await fetch(`${BASE}/${path}${query}`, {
    method,
    headers:
      options.body === undefined
        ? undefined
        : { 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    credentials: 'same-origin',
  });
  if (response.status === 204) return null;
  const data = (await response.json().catch(() => null)) as {
    code?: string;
  } | null;
  if (!response.ok)
    throw new ChallengeApiError(response.status, data?.code ?? null);
  return data as T;
}

/** The visitor's progress, or `null` before their first reading (no participant yet). */
export async function loadProgress(): Promise<ParticipantProgressDto | null> {
  try {
    return await call<ParticipantProgressDto>('GET', 'progress');
  } catch (error) {
    if (error instanceof ChallengeApiError && error.status === 401) return null;
    throw error;
  }
}

/** Who the visitor is, or `null` when they have not started. */
export async function loadMe(): Promise<ParticipantMeDto | null> {
  try {
    return await call<ParticipantMeDto>('GET', 'me');
  } catch (error) {
    if (error instanceof ChallengeApiError && error.status === 401) return null;
    throw error;
  }
}

/** The top of the active edition for a week (`undefined` = the total), with the caller's place. */
export function loadRanking(
  week?: number
): Promise<PublicChallengeRankingDto | null> {
  return call('GET', week === undefined ? 'ranking' : `ranking/${week}`);
}

/** The name the visitor goes by (in the ranking, when they show it); `null` clears it. */
export function updateDisplayName(
  displayName: string | null
): Promise<ParticipantMeDto | null> {
  return call('PATCH', 'me', { body: { displayName } });
}

export function updateShowNameInRanking(
  showNameInRanking: boolean
): Promise<ParticipantMeDto | null> {
  return call('PATCH', 'preferences', { body: { showNameInRanking } });
}

/** Marks the day read. A quiz is graded by `submitQuiz`, which marks its day read itself. */
export function markDayRead(
  day: number,
  locale: string
): Promise<ParticipantProgressDto | null> {
  return call('PUT', `progress/${day}`, { locale, body: {} });
}

/** The visitor's quiz of a day, or `not_started` before they have a participant. */
export async function loadQuiz(day: number): Promise<QuizAttemptDto> {
  try {
    const quiz = await call<QuizAttemptDto>('GET', `quiz/${day}`);
    return quiz ?? { status: 'not_started' };
  } catch (error) {
    if (error instanceof ChallengeApiError && error.status === 401)
      return { status: 'not_started' };
    throw error;
  }
}

/** Starts the quiz of a day, or picks up the open one (coming back counts as a leave). */
export function startQuiz(
  day: number,
  locale: string
): Promise<QuizAttemptDto | null> {
  // This page can show an open question (plan 1.16): it says so, or the server never serves one.
  return call('POST', `quiz/${day}/start`, {
    locale,
    body: { openQuestions: true },
  });
}

export function leaveQuiz(attemptId: string): Promise<QuizLeaveDto | null> {
  return call('POST', `quiz/${attemptId}/leave`, { body: {} });
}

/**
 * `null` = the question was left blank. `openAnswers` carries the written answers aligned with the
 * questions; it is left out for a quiz without any.
 */
export function submitQuiz(
  attemptId: string,
  answers: (number | null)[],
  openAnswers?: (string | null)[]
): Promise<QuizAttemptDto | null> {
  return call('POST', `quiz/${attemptId}/submit`, {
    body: openAnswers ? { answers, openAnswers } : { answers },
  });
}

export function requestEmailCode(
  email: string,
  displayName: string,
  locale: string
): Promise<unknown> {
  return call('POST', 'email-code', {
    locale,
    body: displayName ? { email, displayName } : { email },
  });
}

export function verifyEmailCode(
  email: string,
  code: string,
  locale: string
): Promise<unknown> {
  return call('POST', 'email-code/verify', { locale, body: { email, code } });
}

/**
 * Begins "Continue with Google" on the server and answers the Google page to open; the browser
 * comes back to the settings page with `?google=ok` or `?google=error`.
 */
export async function startGoogleSignIn(locale: string): Promise<string> {
  const start = await call<{ url: string }>('POST', 'google/start', {
    locale,
    body: { target: 'web' },
  });
  if (!start?.url) throw new ChallengeApiError(502, null);
  return start.url;
}

export function deleteMe(): Promise<null> {
  return call('DELETE', 'me');
}

export async function loadPushPublicKey(): Promise<string | null> {
  try {
    return (
      (await call<{ publicKey: string }>('GET', 'push-public-key'))
        ?.publicKey ?? null
    );
  } catch {
    return null;
  }
}

export function savePushSubscription(
  subscription: PushSubscriptionJSON,
  locale: string
): Promise<null> {
  return call('PUT', 'push-subscription', {
    locale,
    body: {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });
}

export function deletePushSubscription(endpoint: string): Promise<null> {
  return call('DELETE', 'push-subscription', { body: { endpoint } });
}

/** The reminders and the release notice, or `null` before the first one is saved. */
export async function loadReminderSettings(): Promise<ChallengeReminderSettings | null> {
  try {
    return await call<ChallengeReminderSettings>('GET', 'reminders');
  } catch (error) {
    if (error instanceof ChallengeApiError && error.status === 401) return null;
    throw error;
  }
}


export function saveReminderSettings(
  settings: ChallengeReminderSettings
): Promise<ChallengeReminderSettings | null> {
  return call<ChallengeReminderSettings>('PUT', 'reminders', {
    body: settings,
  });
}

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

/** The ranking of the visitor's own church (plan 1.15); empty when they have none. */
export function loadChurchRanking(
  week?: number
): Promise<PublicChallengeRankingDto | null> {
  return call(
    'GET',
    week === undefined ? 'ranking/church' : `ranking/church/${week}`
  );
}

/** The visitor's church and what they administer, or `null` before they have a participant. */
export async function loadMyChurch(): Promise<ChurchMeDto | null> {
  try {
    return await call<ChurchMeDto>('GET', 'me/church');
  } catch (error) {
    if (error instanceof ChallengeApiError && error.status === UNAUTHORIZED)
      return null;
    throw error;
  }
}

export function previewChurch(code: string): Promise<ChurchPreviewDto | null> {
  return call('GET', `churches/${encodeURIComponent(code)}`);
}

export function joinChurch(code: string): Promise<ChurchMeDto | null> {
  return call('PUT', 'me/church', { body: { code } });
}

export function leaveChurch(): Promise<ChurchMeDto | null> {
  return call('DELETE', 'me/church');
}

export function createChurch(
  body: CreateChurchBody
): Promise<ChurchMeDto | null> {
  return call('POST', 'churches', { body });
}

/** What the visitor administers, or `null` when nothing (no participant, or not an admin). */
export async function loadAdminContext(): Promise<AdminContextDto | null> {
  try {
    return await call<AdminContextDto>('GET', 'admin');
  } catch (error) {
    const denied =
      error instanceof ChallengeApiError &&
      (error.status === UNAUTHORIZED || error.status === FORBIDDEN);
    if (denied) return null;
    throw error;
  }
}

const withChurch = (path: string, churchId?: string): string =>
  churchId ? `${path}/${churchId}` : path;

export function loadAdminRanking(
  churchId?: string
): Promise<AdminRankingDto | null> {
  return call('GET', withChurch('admin/ranking', churchId));
}

export function loadAdminPenalties(
  churchId?: string
): Promise<AdminPenaltiesDto | null> {
  return call('GET', withChurch('admin/penalties', churchId));
}

export function forgivePenalty(attemptId: string): Promise<null> {
  return call('POST', `admin/penalties/${attemptId}/forgive`, { body: {} });
}

export function loadFairPlay(
  churchId: string
): Promise<FairPlaySettingsDto | null> {
  return call('GET', `admin/churches/${churchId}/fair-play`);
}

export function saveFairPlay(
  churchId: string,
  settings: FairPlaySettingsDto
): Promise<FairPlaySettingsDto | null> {
  return call('PUT', `admin/churches/${churchId}/fair-play`, {
    body: settings,
  });
}

export function loadAdmins(): Promise<AdminMembersDto | null> {
  return call('GET', 'admin/admins');
}

export function addAdmin(body: AddAdminBody): Promise<null> {
  return call('POST', 'admin/admins', { body });
}

export function removeAdmin(participantId: string): Promise<null> {
  return call('DELETE', `admin/admins/${participantId}`);
}
