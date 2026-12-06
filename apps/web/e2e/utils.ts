import { AxeBuilder } from '@axe-core/playwright';
import { type APIRequestContext, expect, type Locator, type Page } from '@playwright/test';

import { type AppPage, type E2eAccount, NAVIGATION_NAME } from './constants';
import { API_URL } from './servers';

/** Value of `aria-current` on the link of the page shown. */
const CURRENT_PAGE_SELECTOR = '[aria-current="page"]';

/**
 * Finds the navigation that the page shows. The sidebar, the tablet rail and the mobile tab bar
 * share their name, and only the one that fits the window is visible: the locator fails when
 * none or several are.
 *
 * @param page Page of the browser.
 * @returns The visible navigation.
 */
export function getNavigation(page: Page): Locator {
  return page.getByRole('navigation', { name: NAVIGATION_NAME });
}

/**
 * Finds the entries of the list of the sidebar marked as the current page, leaving out the
 * button of the composer and the link of the profile.
 *
 * @param page Page of the browser.
 * @returns The current entries: one on the pages of the list and under them, none elsewhere.
 */
export function getCurrentEntries(page: Page): Locator {
  return getNavigation(page).getByRole('list').locator(CURRENT_PAGE_SELECTOR);
}

/** Parameters of {@link expectPageShown}. */
export interface ExpectPageShownParams {
  /** Page of the browser. */
  page: Page;
  /** Page that should be shown. */
  destination: AppPage;
}

/**
 * Waits for a page of the app to show: its address with its search parameters, its title and the
 * title of the tab.
 *
 * @example
 * await expectPageShown({ page, destination: PROFILE_LINK });
 */
export async function expectPageShown({ page, destination }: ExpectPageShownParams) {
  await expect(page).toHaveURL(destination.path);
  await expect(page.getByRole('heading', { level: 1, name: destination.title })).toBeVisible();
  await expect(page).toHaveTitle(destination.documentTitle);
}

/**
 * Runs axe on the whole page in the browser, which computes colors, so contrast is checked too.
 *
 * @param page Page of the browser, once it shows.
 * @returns One line per violation, "rule: help (elements)", empty when there is none.
 */
export async function findAxeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
    return `${violation.id}: ${violation.help} (${targets})`;
  });
}

/** Status of a sign-up that created the account. */
const CREATED_STATUS = 201;

/** Status of a sign-in that opened a session. */
const OK_STATUS = 200;

/** Parameters of {@link signUpThroughApi}. */
export interface SignUpThroughApiParams {
  /** Client of the API of the test, such as the `request` fixture. */
  request: APIRequestContext;
  /** Account to create. */
  account: E2eAccount;
}

/**
 * Creates an account and its workspace through the API, without the screens.
 *
 * @example
 * await signUpThroughApi({ request, account: NAVIGATION_ACCOUNT });
 */
export async function signUpThroughApi({ request, account }: SignUpThroughApiParams) {
  const response = await request.post(`${API_URL}/auth/signup`, {
    data: {
      name: account.name,
      email: account.email,
      password: account.password,
      workspace_name: account.workspaceName,
    },
  });
  expect(response.status(), await response.text()).toBe(CREATED_STATUS);
}

/** Parameters of {@link signInThroughApi}. */
export interface SignInThroughApiParams {
  /** Page of the browser, whose context receives the cookie of the session. */
  page: Page;
  /** Account to sign in with. */
  account: E2eAccount;
}

/**
 * Signs in through the API, without the sign-in page: the context of the page receives the cookie
 * of a session of its own, which the app restores at its first page, as after a reload. Each test
 * opens its own session: a refresh token shared between tests would come back once replaced, and
 * the API would then close every session of the account.
 *
 * @example
 * await signInThroughApi({ page, account: NAVIGATION_ACCOUNT });
 */
export async function signInThroughApi({ page, account }: SignInThroughApiParams) {
  const response = await page.request.post(`${API_URL}/auth/login`, {
    data: { email: account.email, password: account.password, remember: false },
  });
  expect(response.status(), await response.text()).toBe(OK_STATUS);
}

/** Milliseconds in a day. */
const DAY_MS = 86_400_000;

/** Writes a day as `YYYY-MM-DD` on the clock of Paris, the zone of the accounts of the tests. */
const PARIS_DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Gives a day counted from today in Paris.
 *
 * @param offsetDays Days after today: 0 for today, 1 for tomorrow.
 * @returns The day, `YYYY-MM-DD`.
 */
export function parisDay(offsetDays: number): string {
  return PARIS_DAY_FORMAT.format(new Date(Date.now() + offsetDays * DAY_MS));
}

/**
 * Connects a LinkedIn page to the workspace of the signed-in admin through the Simulator, from
 * the accounts page, then goes back to it.
 *
 * @param page Page of the browser, signed in as an admin.
 */
export async function connectLinkedInPage(page: Page) {
  const main = page.getByRole('main');
  await page.goto('/comptes');
  await main.getByRole('button', { name: 'Connecter un compte' }).click();
  const dialog = page.getByRole('dialog', { name: 'Connecter un compte' });
  await dialog.getByRole('button', { name: 'LinkedIn Page entreprise ou profil' }).click();
  await dialog.getByRole('button', { name: 'Continuer' }).click();
  await page
    .getByRole('dialog', { name: 'Autoriser Fanal' })
    .getByRole('button', { name: 'Continuer vers LinkedIn' })
    .click();

  await expect(page.getByRole('dialog', { name: 'C’est fait' })).toBeVisible();
  await page.getByRole('button', { name: 'Retour aux comptes' }).click();
  await expect(main.getByText('1 compte connecté')).toBeVisible();
}

/** Parameters of {@link writePost}. */
export interface WritePostParams {
  /** Page of the browser, on the editor. */
  page: Page;
  /** Text of the post. */
  text: string;
}

/**
 * Picks the LinkedIn page of the workspace in « Publier sur », and writes the text of the post.
 *
 * @example
 * await writePost({ page, text: 'Atelier ouvert samedi.' });
 */
export async function writePost({ page, text }: WritePostParams) {
  await page.getByRole('button', { name: /LinkedIn ·/u }).click();
  await page.getByRole('textbox', { name: 'Contenu' }).fill(text);
}
