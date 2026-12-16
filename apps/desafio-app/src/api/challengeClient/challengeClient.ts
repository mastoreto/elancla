import type { BibleChapterDto } from '@ancla/content/bibleText';
import type {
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
  PublicChallengeDto,
  PublicChallengeRankingDto,
  PublicDevotionalDto,
  QuizAttemptDto,
  QuizLeaveDto,
} from '@ancla/contracts';
import type { TokenStore } from '../tokenStore';

/*
 * The app's client of the challenge site's BFF (D-63, D-65). It marks itself as the Android app,
 * sends the participant token in a header (there is no cookie jar) and keeps the token the BFF
 * hands back: in the `x-participant-token` header when it created a participant, in the body when
 * an email code was verified. The site key is never here.
 */

const CLIENT_HEADER = 'x-desafio-client';
const APP_CLIENT = 'android';
const TOKEN_HEADER = 'x-participant-token';
const REQUEST_TIMEOUT_MS = 15_000;
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const NO_CONTENT = 204;
// A 401 about the Google token says nothing about this device's participant.
const GOOGLE_TOKEN_INVALID = 'google_token_invalid';

export class ChallengeApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null
  ) {
    super(`Challenge API ${status}${code ? ` (${code})` : ''}`);
  }
}

export interface ChallengeClientOptions {
  baseUrl: string;
  tokenStore: TokenStore;
  fetchImpl?: typeof fetch;
}

interface CallOptions {
  locale?: string;
  body?: unknown;
  /** Extra query parameters, after the locale. */
  query?: Record<string, string>;
}

export type ChallengeClient = ReturnType<typeof createChallengeClient>;

export function createChallengeClient(options: ChallengeClientOptions) {
  const { baseUrl, tokenStore } = options;
  const doFetch = options.fetchImpl ?? fetch;

  async function call<T>(
    method: string,
    path: string,
    callOptions: CallOptions = {}
  ): Promise<T | null> {
    const params = new URLSearchParams();
    if (callOptions.locale) params.set('locale', callOptions.locale);
    for (const [name, value] of Object.entries(callOptions.query ?? {}))
      params.set(name, value);
    const query = params.size > 0 ? `?${params}` : '';
    const token = await tokenStore.get();
    const headers: Record<string, string> = {
      [CLIENT_HEADER]: APP_CLIENT,
      Accept: 'application/json',
    };
    if (token) headers[TOKEN_HEADER] = token;
    if (callOptions.body !== undefined)
      headers['Content-Type'] = 'application/json';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await doFetch(
        `${baseUrl}/api/challenge/${path}${query}`,
        {
          method,
          headers,
          body:
            callOptions.body === undefined
              ? undefined
              : JSON.stringify(callOptions.body),
          signal: controller.signal,
        }
      );
      return await readResponse<T>(response, Boolean(token));
    } finally {
      clearTimeout(timer);
    }
  }

  async function readResponse<T>(
    response: Response,
    hadToken: boolean
  ): Promise<T | null> {
    const issued = response.headers.get(TOKEN_HEADER);
    if (issued) await tokenStore.set(issued);
    if (response.status === NO_CONTENT) return null;
    const data = (await response.json().catch(() => null)) as
      | (T & { code?: string })
      | null;
    if (!response.ok) {
      // The server does not know this device any more (erased in the CRM): start over anonymous.
      if (
        response.status === UNAUTHORIZED &&
        hadToken &&
        !issued &&
        data?.code !== GOOGLE_TOKEN_INVALID
      )
        await tokenStore.clear();
      throw new ChallengeApiError(response.status, data?.code ?? null);
    }
    return data;
  }

  async function orNullWhenUnknown<T>(request: Promise<T | null>) {
    try {
      return await request;
    } catch (error) {
      if (error instanceof ChallengeApiError && error.status === UNAUTHORIZED)
        return null;
      throw error;
    }
  }

  /** A call whose answer is a session: the token that comes back (a recovered account) replaces this device's. */
  async function session(
    path: string,
    locale: string,
    body: unknown
  ): Promise<ParticipantMeDto | null> {
    const data = await call<ParticipantMeDto & { token?: string }>(
      'POST',
      path,
      { locale, body }
    );
    if (!data) return null;
    const { token, ...participant } = data;
    if (token) await tokenStore.set(token);
    return participant;
  }

  return {
    /**
     * A chapter of the Bible in a version (YouVersion through the BFF: the App Key stays on the
     * server), or `null` when the chapter does not exist.
     */
    async loadBibleChapter(
      version: string,
      book: string,
      chapter: number
    ): Promise<BibleChapterDto | null> {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await doFetch(
          `${baseUrl}/api/bible/${version}/${book}/${chapter}`,
          {
            headers: {
              [CLIENT_HEADER]: APP_CLIENT,
              Accept: 'application/json',
            },
            signal: controller.signal,
          }
        );
        if (response.status === 404) return null;
        if (!response.ok) throw new ChallengeApiError(response.status, null);
        return (await response.json()) as BibleChapterDto;
      } finally {
        clearTimeout(timer);
      }
    },

    /** The active edition and its days; the same DTO the site's pages render. */
    async loadContent(locale: string): Promise<PublicChallengeDto> {
      const data = await call<PublicChallengeDto>('GET', 'content', { locale });
      if (!data) throw new ChallengeApiError(NO_CONTENT, null);
      return data;
    },

    /** A published day, or `null` when it does not exist (or is not out yet). */
    async loadDevotional(
      slug: string,
      locale: string
    ): Promise<PublicDevotionalDto | null> {
      try {
        return await call<PublicDevotionalDto>(
          'GET',
          `devotionals/${encodeURIComponent(slug)}`,
          // The quiz is graded on the server: its answers are not sent to the app (plan 1.14).
          { locale, query: { grading: 'server' } }
        );
      } catch (error) {
        if (error instanceof ChallengeApiError && error.status === 404)
          return null;
        throw error;
      }
    },

    /** The participant's progress, or `null` before their first reading. */
    loadProgress: () =>
      orNullWhenUnknown(call<ParticipantProgressDto>('GET', 'progress')),

    loadMe: () => orNullWhenUnknown(call<ParticipantMeDto>('GET', 'me')),

    /** The top of the edition for a week (`undefined` = the total), with the caller's place. */
    loadRanking: (week?: number) =>
      call<PublicChallengeRankingDto>(
        'GET',
        week === undefined ? 'ranking' : `ranking/${week}`
      ),

    setShowNameInRanking: (showNameInRanking: boolean) =>
      call<ParticipantMeDto>('PATCH', 'preferences', {
        body: { showNameInRanking },
      }),

    /** Marks the day read. A quiz is graded by `submitQuiz`, which marks its day read itself. */
    markDayRead: (day: number, locale: string) =>
      call<ParticipantProgressDto>('PUT', `progress/${day}`, {
        locale,
        body: {},
      }),

    /** The quiz of a day as this participant stands in it; `not_started` without a participant. */
    async loadQuiz(day: number): Promise<QuizAttemptDto> {
      const quiz = await orNullWhenUnknown(
        call<QuizAttemptDto>('GET', `quiz/${day}`)
      );
      return quiz ?? { status: 'not_started' };
    },

    /** Starts the quiz of a day, or picks up the open one (coming back counts as a leave). */
    startQuiz: (day: number, locale: string) =>
      // The app can show an open question (plan 1.16): it says so, or the server never serves one.
      call<QuizAttemptDto>('POST', `quiz/${day}/start`, {
        locale,
        body: { openQuestions: true },
      }),

    leaveQuiz: (attemptId: string) =>
      call<QuizLeaveDto>('POST', `quiz/${attemptId}/leave`, { body: {} }),

    /**
     * `null` = the question was left blank. `openAnswers` carries the written answers aligned with
     * the questions; it is left out for a quiz without any.
     */
    submitQuiz: (
      attemptId: string,
      answers: (number | null)[],
      openAnswers?: (string | null)[]
    ) =>
      call<QuizAttemptDto>('POST', `quiz/${attemptId}/submit`, {
        body: openAnswers ? { answers, openAnswers } : { answers },
      }),

    requestEmailCode: (email: string, displayName: string, locale: string) =>
      call<unknown>('POST', 'email-code', {
        locale,
        body: displayName ? { email, displayName } : { email },
      }),

    /** Verifies the code; the answer's token (a recovered account) replaces this device's. */
    verifyEmailCode: (email: string, code: string, locale: string) =>
      session('email-code/verify', locale, { email, code }),

    /** Begins "Continue with Google" on the server: the Google page to open in the browser. */
    async startGoogleSignIn(
      challenge: string,
      locale: string
    ): Promise<string> {
      const data = await call<{ url: string }>('POST', 'google/start', {
        locale,
        body: { target: 'app', challenge },
      });
      if (!data) throw new ChallengeApiError(NO_CONTENT, null);
      return data.url;
    },

    /** Ends it with the proof the browser brought back; same answer as the email code. */
    finishGoogleSignIn: (handoff: string, verifier: string, locale: string) =>
      session('google/finish', locale, { handoff, verifier }),

    /** The ranking of the participant's own church (plan 1.15); empty without one. */
    loadChurchRanking: (week?: number) =>
      call<PublicChallengeRankingDto>(
        'GET',
        week === undefined ? 'ranking/church' : `ranking/church/${week}`
      ),

    /** The participant's church and what they administer; `null` before they have a participant. */
    loadMyChurch: () =>
      orNullWhenUnknown(call<ChurchMeDto>('GET', 'me/church')),

    previewChurch: (code: string) =>
      call<ChurchPreviewDto>('GET', `churches/${encodeURIComponent(code)}`),

    /** Joining needs no account; changing church only works during the first week. */
    joinChurch: (code: string) =>
      call<ChurchMeDto>('PUT', 'me/church', { body: { code } }),

    leaveChurch: () => call<ChurchMeDto>('DELETE', 'me/church'),

    createChurch: (body: CreateChurchBody) =>
      call<ChurchMeDto>('POST', 'churches', { body }),

    /** What the participant administers, or `null` when nothing (the server decides). */
    async loadAdminContext(): Promise<AdminContextDto | null> {
      try {
        return await call<AdminContextDto>('GET', 'admin');
      } catch (error) {
        const denied =
          error instanceof ChallengeApiError &&
          (error.status === UNAUTHORIZED || error.status === FORBIDDEN);
        if (denied) return null;
        throw error;
      }
    },

    loadAdminRanking: (churchId?: string) =>
      call<AdminRankingDto>(
        'GET',
        churchId ? `admin/ranking/${churchId}` : 'admin/ranking'
      ),

    loadAdminPenalties: (churchId?: string) =>
      call<AdminPenaltiesDto>(
        'GET',
        churchId ? `admin/penalties/${churchId}` : 'admin/penalties'
      ),

    forgivePenalty: (attemptId: string) =>
      call<null>('POST', `admin/penalties/${attemptId}/forgive`, { body: {} }),

    loadFairPlay: (churchId: string) =>
      call<FairPlaySettingsDto>('GET', `admin/churches/${churchId}/fair-play`),

    saveFairPlay: (churchId: string, settings: FairPlaySettingsDto) =>
      call<FairPlaySettingsDto>('PUT', `admin/churches/${churchId}/fair-play`, {
        body: settings,
      }),

    loadAdmins: () => call<AdminMembersDto>('GET', 'admin/admins'),

    addAdmin: (body: AddAdminBody) =>
      call<null>('POST', 'admin/admins', { body }),

    removeAdmin: (participantId: string) =>
      call<null>('DELETE', `admin/admins/${participantId}`),

    /** Erases the participant on the server and forgets the token. */
    async deleteMe(): Promise<void> {
      // Nobody has data before their first reading: a 401 already means "deleted".
      await orNullWhenUnknown(call<null>('DELETE', 'me'));
      await tokenStore.clear();
    },
  };
}
