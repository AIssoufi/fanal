import { createRootRouteWithContext, createRoute, notFound, Outlet } from '@tanstack/react-router';

import { accountsQueryOptions } from '../api/accounts';
import { googleSignUpQueryOptions } from '../api/auth';
import { draftsQueryOptions, isMissingPostError, postQueryOptions } from '../api/posts';
import { profileQueryOptions } from '../api/profile';
import { pendingPostsQueryOptions, postHistoryQueryOptions } from '../api/reviews';
import { statsQueryOptions } from '../api/stats';
import { invitationQueryOptions, membersQueryOptions } from '../api/team';
import { AppLayout } from '../components/AppLayout/AppLayout';
import { MenuPage } from '../components/AppLayout/MenuPage/MenuPage';
import { NotFoundPage } from '../components/NotFoundPage/NotFoundPage';
import { PublicLayout } from '../components/PublicLayout/PublicLayout';
import { AccountSettingsRoute } from '../features/accounts/AccountSettingsRoute/AccountSettingsRoute';
import { AccountsPage } from '../features/accounts/AccountsPage/AccountsPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage/ForgotPasswordPage';
import { InvitationPage } from '../features/auth/InvitationPage/InvitationPage';
import { LoginPage } from '../features/auth/LoginPage/LoginPage';
import { GoogleSignupPage } from '../features/auth/GoogleSignupPage/GoogleSignupPage';
import { SignupPage } from '../features/auth/SignupPage/SignupPage';
import { CalendarRoute } from '../features/calendar/CalendarRoute/CalendarRoute';
import { ComposeRoute } from '../features/compose/ComposeRoute/ComposeRoute';
import { DashboardPage } from '../features/dashboard/DashboardPage/DashboardPage';
import { DraftsPage } from '../features/drafts/DraftsPage/DraftsPage';
import { LegalLayout } from '../features/legal/LegalLayout/LegalLayout';
import { LegalNoticePage } from '../features/legal/LegalNoticePage/LegalNoticePage';
import { PrivacyPage } from '../features/legal/PrivacyPage/PrivacyPage';
import { ProfilePage } from '../features/profile/ProfilePage/ProfilePage';
import { ReviewRoute } from '../features/review/ReviewRoute/ReviewRoute';
import { StatsPage } from '../features/stats/StatsPage/StatsPage';
import type { RouterContext } from './types';
import { parseAccountsSearch } from './utils/accounts';
import { parseCalendarSearch } from './utils/calendar';
import { parseLinkTokenSearch } from './utils/linkToken';
import { parseProfileSearch } from './utils/profile';
import { parseLoginSearch } from './utils/returnPath';
import { parseReviewSearch } from './utils/review';
import { requireSession } from './utils/session';
import { parseStatsSearch, toStatsPeriod } from './utils/stats';

// Routes of the screen index of `docs/maquettes/README.md`. Each page is a placeholder until its
// ticket builds the screen.

/**
 * Root of every page, which gives the routes the client of the data layer; an unknown address
 * shows the not-found page.
 */
const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  notFoundComponent: NotFoundPage,
});

/**
 * Pages of a signed-in user, with the navigation. Each one opens once the session is there: without
 * one, the sign-in page opens, then brings the user back.
 */
const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: ({ location }) => requireSession({ href: location.href }),
  component: AppLayout,
});

/** Pages without navigation: sign-in, sign-up and password reset. */
const publicLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'public',
  component: PublicLayout,
});

/**
 * Legal pages (ticket T23d), public, with or without a session: their own top bar leads to the
 * sign-in.
 */
const legalLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'legal',
  component: LegalLayout,
});

/** Mentions légales (ticket T23d). */
const legalNoticeRoute = createRoute({
  getParentRoute: () => legalLayoutRoute,
  path: '/mentions-legales',
  component: LegalNoticePage,
});

/** Politique de confidentialité (ticket T23d). */
const privacyRoute = createRoute({
  getParentRoute: () => legalLayoutRoute,
  path: '/confidentialite',
  component: PrivacyPage,
});

/**
 * Dashboard, the home page (ticket T20). It reads its figures as it shows, so that its header
 * never waits for them.
 */
const dashboardRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/',
  component: DashboardPage,
});

/**
 * Editor of a new post: the route loads the accounts of the workspace before it shows. A viewer
 * sees the access denied screen instead (ticket T15f). It renders the component of the saved post,
 * so the editor stays mounted when the autosave gives the draft its address (ticket T05e).
 */
const composeRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/publier',
  loader: ({ context }) => context.queryClient.query(accountsQueryOptions()).catch(() => undefined),
  component: ComposeRoute,
});

/**
 * Editor of a saved post: the route loads the accounts and the post before it shows. An address
 * that names no post of the workspace, gone or mistyped, shows the not found page. A viewer reads
 * the post there without changing it.
 */
const composePostRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/publier/$postId',
  loader: async ({ context, params }) => {
    const { queryClient } = context;
    await Promise.all([
      queryClient.query(accountsQueryOptions()).catch(() => undefined),
      queryClient.query(postQueryOptions(params.postId)).catch((error: unknown) => {
        if (isMissingPostError(error)) {
          notFound({ throw: true });
        }
      }),
    ]);
  },
  component: ComposeRoute,
});

/** Calendar, by month or by week with `?vue=semaine` (ticket T14). */
const calendarRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/calendrier',
  validateSearch: parseCalendarSearch,
  component: CalendarRoute,
});

/**
 * Drafts. The loader reads the first list without throwing: a failed read reaches the page, whose
 * query throws a server error to the error page, so that "Réessayer" reads it again.
 */
const draftsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/brouillons',
  loader: ({ context }) => context.queryClient.query(draftsQueryOptions()).catch(() => undefined),
  component: DraftsPage,
});

/**
 * Review of a post with `?publication=<id>` (ticket T16c), or the posts waiting for review
 * (ticket T16d). The route loads the post and its history, or the list, before the screen shows;
 * an address that names no post of the workspace, gone or mistyped, shows the not found page.
 */
const reviewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/validation',
  validateSearch: parseReviewSearch,
  loaderDeps: ({ search }) => parseReviewSearch(search),
  loader: async ({ context, deps }) => {
    const { queryClient } = context;
    const { publication } = deps;
    if (publication === undefined) {
      await queryClient.query(pendingPostsQueryOptions()).catch(() => undefined);
      return;
    }
    await Promise.all([
      queryClient.query(postHistoryQueryOptions(publication)).catch(() => undefined),
      queryClient.query(postQueryOptions(publication)).catch((error: unknown) => {
        if (isMissingPostError(error)) {
          notFound({ throw: true });
        }
      }),
    ]);
  },
  component: ReviewRoute,
});

/**
 * Accounts and team (tickets T15 and T17): the social accounts and the team, read before the page
 * shows. The loader never fails: a failed read reaches the server error page from the page, whose
 * "Réessayer" reads again. The network sends the browser back here after a connection, with
 * `?connecte=<id>`, `?reconnecte=<id>` or `?echec=<reason>`. The settings of an account open over
 * the page, at `/comptes/<id>`.
 */
const accountsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/comptes',
  validateSearch: parseAccountsSearch,
  loader: async ({ context }) => {
    const { queryClient } = context;
    await Promise.all([
      queryClient.query(accountsQueryOptions()).catch(() => undefined),
      queryClient.query(membersQueryOptions()).catch(() => undefined),
    ]);
  },
  component: AccountsPage,
});

/**
 * Settings of a social account (ticket T17f), a dialog over the accounts page, which stays below
 * it. The loader reads the accounts and shows the not found page for an id that the workspace
 * does not have, such as a disconnected account; a failed read leaves the page to tell it.
 */
const accountSettingsRoute = createRoute({
  getParentRoute: () => accountsRoute,
  path: '$accountId',
  loader: async ({ context, params }) => {
    const accounts = await context.queryClient.query(accountsQueryOptions()).catch(() => undefined);
    const isUnknownAccount =
      accounts !== undefined && !accounts.items.some(({ id }) => id === params.accountId);
    if (isUnknownAccount) {
      notFound({ throw: true });
    }
  },
  component: AccountSettingsRoute,
});

/**
 * Statistics, over the period of `?periode=7j`, `30j` or `90j`, 30 days without it. The loader
 * reads the period of the address without throwing: a failed read reaches the page, whose query
 * throws a server error to the error page, so that "Réessayer" reads them again. Another period,
 * picked on the page, is read by the page, which keeps the figures shown until the API answers.
 */
const statsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/statistiques',
  validateSearch: parseStatsSearch,
  loader: ({ context, location }) =>
    context.queryClient
      .query(statsQueryOptions(toStatsPeriod(parseStatsSearch(location.search))))
      .catch(() => undefined),
  component: StatsPage,
});

/**
 * Profile of the signed-in user (ticket T08c), read before the page shows; `suppression` brings
 * the outcome of the proof with Google of a user who deletes their account. The loader never
 * fails: the page reads the cache, and its query takes a failed read to the server error page,
 * whose "Réessayer" reads again, which a failed loader would not.
 */
const profileRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/profil',
  validateSearch: parseProfileSearch,
  loader: ({ context }) => context.queryClient.query(profileQueryOptions()).catch(() => undefined),
  component: ProfilePage,
});

/** Menu of the other pages, behind the "Menu" tab on a phone (ticket T22). */
const menuRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/menu',
  component: MenuPage,
});

/** Sign-in (ticket T07b), which brings the user back to the page of its `retour` parameter. */
const loginRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: '/connexion',
  validateSearch: parseLoginSearch,
  component: LoginPage,
});

/** Sign-up (ticket T07b). */
const signupRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: '/inscription',
  component: SignupPage,
});

/**
 * Step of the sign-up with Google (issue #135), where the API sends an address that Google
 * verified without an account. The address is read before the page shows; the read never fails
 * the loader: the page reads the cache, and tells an expired sign-up itself.
 */
const googleSignupRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: '/inscription/google',
  loader: ({ context }) =>
    context.queryClient.query(googleSignUpQueryOptions()).catch(() => undefined),
  component: GoogleSignupPage,
});

/**
 * Password reset (ticket T08b): the request of a link, or, with the `jeton` of the link of the
 * e-mail, the new password.
 */
const forgotPasswordRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: '/mot-de-passe-oublie',
  validateSearch: parseLinkTokenSearch,
  component: ForgotPasswordPage,
});

/**
 * Page of the link of an invitation (tickets T15c and T15g), which starts to read the invitation
 * of its `jeton` without waiting for it: the page shows its skeleton meanwhile, then reads the
 * cache. The read never fails the loader.
 */
const invitationRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: '/invitation',
  validateSearch: parseLinkTokenSearch,
  loaderDeps: ({ search }) => ({ token: search.jeton }),
  loader: ({ context, deps }) => {
    if (deps.token !== undefined) {
      void context.queryClient.query(invitationQueryOptions(deps.token)).catch(() => undefined);
    }
  },
  component: InvitationPage,
});

/** Every route of the app. */
export const routeTree = rootRoute.addChildren([
  appLayoutRoute.addChildren([
    dashboardRoute,
    composeRoute,
    composePostRoute,
    calendarRoute,
    draftsRoute,
    reviewRoute,
    accountsRoute.addChildren([accountSettingsRoute]),
    statsRoute,
    profileRoute,
    menuRoute,
  ]),
  publicLayoutRoute.addChildren([
    loginRoute,
    signupRoute,
    googleSignupRoute,
    forgotPasswordRoute,
    invitationRoute,
  ]),
  legalLayoutRoute.addChildren([legalNoticeRoute, privacyRoute]),
]);
