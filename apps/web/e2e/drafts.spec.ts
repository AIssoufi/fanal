import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import { API_URL } from './servers';
import { findAxeViolations, getNavigation, signInThroughApi, signUpThroughApi } from './utils';

/** Account of the drafts journey, new in the empty database of the run. */
const DRAFTS_ACCOUNT = {
  name: 'Léa Garnier',
  email: 'lea@verrerie-garnier.fr',
  password: 'Verrerie2026',
  workspaceName: 'Verrerie Garnier',
} as const satisfies E2eAccount;

/** Status of a sign-in that opened a session. */
const OK_STATUS = 200;

/** Status of a post that the API created. */
const CREATED_STATUS = 201;

/**
 * Drafts that the journey writes through the API, in order: the last one written is the most
 * recent change. Their planned dates are in 2027, ahead of any run.
 */
const DRAFTS = [
  {
    title: 'Portes ouvertes de la verrerie',
    body: 'Venez voir souffler le verre samedi, de 10 h à 18 h.',
    scheduled_at: '2027-03-13T09:00:00Z',
  },
  {
    title: 'Nouvelle collection Opaline',
    body: 'Les suspensions arrivent en boutique la semaine prochaine.',
  },
  {
    title: 'Atelier de fin d’hiver',
    body: 'Un atelier pour apprendre les bases du soufflage.',
    scheduled_at: '2027-02-20T14:00:00Z',
  },
] as const;

/**
 * Writes the drafts of the journey through the API, without the editor, which comes with T10.
 *
 * @param request Client of the API of the test.
 */
async function writeDrafts(request: APIRequestContext): Promise<void> {
  const login = await request.post(`${API_URL}/auth/login`, {
    data: { email: DRAFTS_ACCOUNT.email, password: DRAFTS_ACCOUNT.password, remember: false },
  });
  expect(login.status(), await login.text()).toBe(OK_STATUS);
  const { access_token: accessToken } = (await login.json()) as { access_token: string };
  for (const draft of DRAFTS) {
    const response = await request.post(`${API_URL}/posts`, {
      data: draft,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status(), await response.text()).toBe(CREATED_STATUS);
  }
}

/**
 * Reads the titles of the listed drafts, in order.
 *
 * @param page Page of the browser.
 * @returns A locator of the titles.
 */
function draftTitles(page: Page) {
  return page.getByRole('main').getByRole('heading', { level: 2 });
}

test('lists, searches, sorts and deletes the drafts of the workspace', async ({
  page,
  request,
}) => {
  await signUpThroughApi({ request, account: DRAFTS_ACCOUNT });
  await writeDrafts(request);
  await signInThroughApi({ page, account: DRAFTS_ACCOUNT });

  await page.goto('/brouillons');

  await expect(page).toHaveTitle('Fanal, brouillons');
  await expect(page.getByRole('heading', { level: 1, name: 'Brouillons' })).toBeVisible();
  await expect(page.getByText('3 brouillons')).toBeVisible();
  await expect(draftTitles(page)).toHaveText([
    'Atelier de fin d’hiver',
    'Nouvelle collection Opaline',
    'Portes ouvertes de la verrerie',
  ]);
  await expect(page.getByText('Samedi 20 février 2027, 15 h 00')).toBeVisible();
  await expect(page.getByText('Sans date')).toBeVisible();
  await expect(getNavigation(page).getByRole('link', { name: /^Brouillons/ })).toContainText('3');
  expect(await findAxeViolations(page)).toEqual([]);

  await page.getByRole('searchbox', { name: 'Rechercher un brouillon' }).fill('suspensions');
  await expect(page.getByText('1 brouillon', { exact: true })).toBeVisible();
  await expect(draftTitles(page)).toHaveText(['Nouvelle collection Opaline']);

  await page.getByRole('searchbox', { name: 'Rechercher un brouillon' }).fill('lampadaire');
  await expect(
    page.getByText(
      'Aucun brouillon ne correspond. Essayez un autre mot ou créez une nouvelle publication.',
    ),
  ).toBeVisible();

  await page.getByRole('searchbox', { name: 'Rechercher un brouillon' }).fill('');
  await page.getByRole('button', { name: 'Par date prévue' }).click();
  await expect(draftTitles(page)).toHaveText([
    'Atelier de fin d’hiver',
    'Portes ouvertes de la verrerie',
    'Nouvelle collection Opaline',
  ]);

  await page
    .getByRole('listitem')
    .filter({ hasText: 'Portes ouvertes de la verrerie' })
    .getByRole('button', { name: 'Supprimer' })
    .click();
  const dialog = page.getByRole('alertdialog', {
    name: 'Supprimer le brouillon « Portes ouvertes de la verrerie » ?',
  });
  await expect(dialog).toBeVisible();
  expect(await findAxeViolations(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Supprimer' }).click();

  await expect(page.getByText('Brouillon supprimé.')).toBeVisible();
  await expect(page.getByText('2 brouillons')).toBeVisible();
  await expect(draftTitles(page)).toHaveText([
    'Atelier de fin d’hiver',
    'Nouvelle collection Opaline',
  ]);
  await expect(page.getByRole('heading', { level: 1, name: 'Brouillons' })).toBeFocused();
  await expect(getNavigation(page).getByRole('link', { name: /^Brouillons/ })).toContainText('2');

  await page.reload();
  await expect(page.getByText('2 brouillons')).toBeVisible();
});
