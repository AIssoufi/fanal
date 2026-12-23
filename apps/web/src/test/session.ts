import { http } from 'msw/http';

import { logIn, openDemoSession, signUp, signUpWithGoogle } from '../api/auth';
import { acceptInvitation } from '../api/team';
import { sessionStore } from '../api/session/store';
import type { SessionResponse, SignUpRequest } from '../api/types';
import type { SessionSummary } from '../components/AppLayout/types';
import { DEMO_ACCOUNT } from '../mocks/auth/constants';
import { mockAuthState } from '../mocks/auth/state';
import { DEMO_INVITATION, DEMO_VIEWER_INVITATION } from '../mocks/team/constants';
import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';

/** Lifetime of the access token of {@link buildSessionResponse}, in seconds: 15 minutes. */
export const TEST_TOKEN_LIFETIME_SECONDS = 900;

/**
 * Builds a session as the API answers it, for the demo account.
 *
 * @param overrides Members to change, such as the access token or its lifetime.
 * @returns The body of the session.
 */
export function buildSessionResponse(overrides: Partial<SessionResponse> = {}): SessionResponse {
  return {
    access_token: 'test-access-token',
    token_type: 'bearer',
    expires_in: TEST_TOKEN_LIFETIME_SECONDS,
    user: {
      id: DEMO_ACCOUNT.id,
      email: DEMO_ACCOUNT.email,
      name: DEMO_ACCOUNT.name,
      is_demo: false,
      has_password: true,
    },
    workspace: { ...DEMO_ACCOUNT.workspace },
    ...overrides,
  };
}

/** Parameters of {@link openTestSession}. */
export interface OpenTestSessionParams {
  /** Access token of the session. */
  accessToken?: string;
  /** Milliseconds before the access token expires: 15 minutes by default. */
  expiresInMs?: number;
  /**
   * Whether the user has a password; `false` for an account created with Google.
   *
   * @default true
   */
  hasPassword?: boolean;
}

/** Session of the mocks that the access tokens of {@link openTestSession} belong to. */
const TEST_SESSION_ID = 'test-session';

/**
 * Signs the app in for a test, without the API: the session store holds a session whose token
 * expires when asked. The mocks of the API take its token as one of the demo account, so the
 * pages and the navigation read their data; the renewal of the session still goes through
 * `/auth/refresh`, which knows no cookie.
 *
 * @param params The token and when it expires.
 */
export function openTestSession({
  accessToken = 'test-access-token',
  expiresInMs = TEST_TOKEN_LIFETIME_SECONDS * 1000,
  hasPassword = true,
}: OpenTestSessionParams = {}): void {
  const response = buildSessionResponse({ access_token: accessToken, expires_in: 0 });
  sessionStore.getState().openSession({
    response: { ...response, user: { ...response.user, has_password: hasPassword } },
  });
  mockAuthState.accessTokens.set(accessToken, {
    accountId: DEMO_ACCOUNT.id,
    sessionId: TEST_SESSION_ID,
  });
  const { session } = sessionStore.getState();
  if (session) {
    sessionStore.setState({ session: { ...session, expiresAt: Date.now() + expiresInMs } });
  }
}

/** Name of the viewer of the tests, who joins Maison Lumen through the invitation of the mocks. */
export const TEST_VIEWER_NAME = 'Inès Leroy';

/**
 * Signs the app in as a viewer of Maison Lumen, through the API: Inès Leroy accepts the viewer
 * invitation of the mocks, whose session opens in the store, as the page of the link does.
 */
export async function openViewerTestSession(): Promise<void> {
  const response = await acceptInvitation({
    token: DEMO_VIEWER_INVITATION.token,
    body: { name: TEST_VIEWER_NAME, password: DEMO_ACCOUNT.password },
  });
  sessionStore.getState().openSession({ response, remember: false });
}

/**
 * Name of the editor of the tests whose posts go through a review, who joins Maison Lumen through
 * the editor invitation of the mocks.
 */
export const TEST_REVIEWED_EDITOR_NAME = 'Léa Moreau';

/**
 * Signs the app in as an editor of Maison Lumen whose posts go through a review, through the
 * API: Léa Moreau accepts the editor invitation of the mocks, whose session opens in the store.
 */
export async function openReviewedEditorTestSession(): Promise<void> {
  const response = await acceptInvitation({
    token: DEMO_INVITATION.token,
    body: { name: TEST_REVIEWED_EDITOR_NAME, password: DEMO_ACCOUNT.password },
  });
  sessionStore.getState().openSession({ response, remember: false });
}

/**
 * Signs the app in as an editor of Maison Lumen whose posts go out without a review, but on an
 * account that asks one, such as the Facebook page of the mocks: Léa Moreau accepts the editor
 * invitation of the mocks, then an admin unticks « validation requise » for her.
 */
export async function openEditorTestSession(): Promise<void> {
  const response = await acceptInvitation({
    token: DEMO_INVITATION.token,
    body: { name: TEST_REVIEWED_EDITOR_NAME, password: DEMO_ACCOUNT.password },
  });
  const workspace = { ...response.workspace, requires_review: false };
  const account = mockAuthState.accounts.find(({ email }) => email === DEMO_INVITATION.email);
  if (account) {
    account.workspace = workspace;
  }
  sessionStore.getState().openSession({ response: { ...response, workspace }, remember: false });
}

/**
 * Signs the app in as Visiteur Démo, the shared demo account of the mocks, through the API, as the
 * button « Essayer la démo » does.
 *
 * @returns The session that the mocks answered.
 */
export async function openDemoTestSession(): Promise<SessionResponse> {
  const response = await openDemoSession();
  sessionStore.getState().openSession({ response, remember: false });
  return response;
}

/** Parameters of {@link openDemoAdminTestSession}. */
interface OpenDemoAdminTestSessionParams {
  /**
   * Whether the app knows the demo, `true` by default. With `false`, the pages still offer the
   * actions that the API refuses, as one opened before the refusal.
   */
  isDemoKnown?: boolean;
}

/**
 * Signs the app in as Visiteur Démo with the administrator role, through the API: the shared demo
 * account of the mocks becomes an admin of Maison Lumen, as a visitor who tries that role.
 *
 * @param params Whether the app knows that the session is the demo's.
 */
export async function openDemoAdminTestSession({
  isDemoKnown = true,
}: OpenDemoAdminTestSessionParams = {}): Promise<void> {
  const response = await openDemoSession();
  const workspace = { ...response.workspace, role: 'admin' as const };
  const account = mockAuthState.accounts.find(({ id }) => id === response.user.id);
  if (account) {
    account.workspace = workspace;
  }
  const user = { ...response.user, is_demo: isDemoKnown };
  sessionStore
    .getState()
    .openSession({ response: { ...response, user, workspace }, remember: false });
}

/** Workspace that the sign-up with Google of the tests creates, for Jade Morel. */
export const TEST_GOOGLE_WORKSPACE_NAME = 'Atelier Morel';

/**
 * Signs the app in on a workspace created during the session: Jade Morel, the Google account of
 * the mocks without an account of Fanal, signs up with Google for Atelier Morel, whose session
 * opens in the store, as the step `/inscription/google` does.
 *
 * @returns The session that the mocks answered, on the new workspace.
 */
export async function openGoogleSignUpTestSession(): Promise<SessionResponse> {
  const response = await signUpWithGoogle({
    workspace_name: TEST_GOOGLE_WORKSPACE_NAME,
    accept_terms: true,
  });
  sessionStore.getState().openSession({ response, remember: false });
  return response;
}

/** Account that the sign-up of the tests creates, with its workspace Atelier Morel. */
export const TEST_SIGN_UP: SignUpRequest = {
  name: 'Inès Morel',
  email: 'ines@atelier-morel.fr',
  password: 'Atelier2026',
  workspace_name: 'Atelier Morel',
};

/**
 * Signs the app in on a workspace created during the session by the sign-up form: Inès Morel
 * signs up for Atelier Morel, of which she is the admin, and her session opens in the store, as
 * the page `/inscription` does.
 *
 * @returns The session that the mocks answered, on the new workspace.
 */
export async function openSignUpTestSession(): Promise<SessionResponse> {
  const response = await signUp(TEST_SIGN_UP);
  sessionStore.getState().openSession({ response, remember: false });
  return response;
}

/** Number of requests that reached a route, read once the test has run. */
export interface RequestCounter {
  /** Requests so far. */
  count: number;
}

/**
 * Counts the renewals sent to the mocks of the API, which still answer them.
 *
 * @returns The counter, which grows with each `POST /auth/refresh`.
 */
export function countRefreshRequests(): RequestCounter {
  const counter: RequestCounter = { count: 0 };
  server.use(
    http.post(apiUrl('/auth/refresh'), () => {
      counter.count += 1;
      // Returning nothing lets the default mock answer.
      return undefined;
    }),
  );
  return counter;
}

/**
 * Signs the demo account in on the mocks of the API, which put a refresh token in their cookie,
 * without opening a session in the app: as after a reload, the next renewal restores it.
 */
export async function signInOnMocks(): Promise<void> {
  await logIn({ email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password, remember: false });
}

/**
 * Signs the demo account in on the mocks of the API and opens its session in the app, as the
 * sign-in page does, so that the `/me` routes of the mocks know its access token.
 *
 * @returns The session that the mocks answered.
 */
export async function signInWithMocks(): Promise<SessionResponse> {
  const response = await logIn({
    email: DEMO_ACCOUNT.email,
    password: DEMO_ACCOUNT.password,
    remember: false,
  });
  sessionStore.getState().openSession({ response });
  return response;
}

/**
 * What the navigation shows of the demo session, with the counts of the Sidebar mockup, which
 * the session of the API does not give yet (tickets T09 and T17).
 */
export const DEMO_SESSION_SUMMARY: SessionSummary = {
  userName: 'Camille Roux',
  workspaceName: 'Maison Lumen',
  connectedAccountCount: 5,
  draftCount: 4,
};
