import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import { API_URL } from './servers';
import {
  findAxeViolations,
  getCurrentEntries,
  getNavigation,
  signInThroughApi,
  signUpThroughApi,
} from './utils';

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

/** Text that the journey writes in the editor. */
const EDITOR_TEXT = 'Fermeture exceptionnelle de la boutique lundi.';

/** Reply that the journey adds to the thread of its draft. */
const THREAD_REPLY = 'Ouverture mardi à 10 h, comme chaque semaine.';

/** Address of the editor of a saved post, `/publier/` followed by its id. */
const POST_ADDRESS = /\/publier\/[\da-f-]{36}$/u;

/**
 * Signs in to the API as the account of the journey.
 *
 * @param request Client of the API of the test.
 * @returns The access token of the session.
 */
async function signInToApi(request: APIRequestContext): Promise<string> {
  const login = await request.post(`${API_URL}/auth/login`, {
    data: { email: DRAFTS_ACCOUNT.email, password: DRAFTS_ACCOUNT.password, remember: false },
  });
  expect(login.status(), await login.text()).toBe(OK_STATUS);
  const { access_token: accessToken } = (await login.json()) as { access_token: string };
  return accessToken;
}

/**
 * Writes the drafts of the journey through the API, faster than the editor.
 *
 * @param request Client of the API of the test.
 */
async function writeDrafts(request: APIRequestContext): Promise<void> {
  const accessToken = await signInToApi(request);
  for (const draft of DRAFTS) {
    const response = await request.post(`${API_URL}/posts`, {
      data: draft,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status(), await response.text()).toBe(CREATED_STATUS);
  }
}

/**
 * Reads the thread of a post as the API saved it.
 *
 * @param request Client of the API of the test.
 * @param address Address of the editor of the post, which ends with its id.
 * @returns The next messages of its thread.
 */
async function readThread(request: APIRequestContext, address: string): Promise<string[]> {
  const postId = new URL(address).pathname.split('/').at(-1) ?? '';
  const accessToken = await signInToApi(request);
  const response = await request.get(`${API_URL}/posts/${postId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  expect(response.status(), await response.text()).toBe(OK_STATUS);
  const { thread } = (await response.json()) as { thread: string[] };
  return thread;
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

test('lists, searches, sorts and deletes the drafts, then writes one in the editor', async ({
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

  // The editor, on a workspace without social account until T17: the text saves itself, the
  // draft takes the address of its post, survives a reload, cannot be scheduled without an
  // account, then joins the drafts.
  await page.getByRole('main').getByRole('link', { name: 'Nouvelle publication' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nouvelle publication' })).toBeVisible();
  await expect(page.getByText('Aucun compte sélectionné')).toBeVisible();
  await expect(page.getByText('Sélectionnez au moins un compte pour voir l’aperçu.')).toBeVisible();
  expect(await findAxeViolations(page)).toEqual([]);

  await page.getByRole('textbox', { name: 'Contenu' }).fill(EDITOR_TEXT);
  await expect(page).toHaveURL(POST_ADDRESS);
  await expect(getCurrentEntries(page)).toHaveAccessibleName('Publications');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Contenu' })).toHaveValue(EDITOR_TEXT);
  await expect(page).toHaveTitle('Fanal, modifier le brouillon');

  const pageHeader = page.getByRole('main').locator('header');
  await pageHeader.getByRole('button', { name: 'Aperçu plein écran' }).click();
  const preview = page.getByRole('dialog', { name: 'Aperçu' });
  await expect(preview.getByText('aucun compte')).toBeVisible();
  await expect(
    preview.getByText('Sélectionnez au moins un compte pour voir l’aperçu.'),
  ).toBeVisible();
  expect(await findAxeViolations(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(preview).toBeHidden();
  await expect(pageHeader.getByRole('button', { name: 'Aperçu plein écran' })).toBeFocused();

  await pageHeader.getByRole('button', { name: 'Programmer' }).click();
  await expect(page.getByRole('group', { name: 'Publier sur' })).toHaveAccessibleDescription(
    'Choisissez au moins un compte.',
  );
  await expect(page.getByLabel('Date')).toHaveAccessibleDescription(
    'Choisissez une date et une heure.',
  );

  await page
    .getByRole('group', { name: 'Programmation' })
    .getByRole('button', { name: 'Brouillon' })
    .click();
  await expect(page.getByText('Choisissez au moins un compte.')).toBeHidden();
  await pageHeader.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Brouillons' })).toBeVisible();
  await expect(page.getByText('Brouillon enregistré')).toBeVisible();
  await expect(page.getByText('3 brouillons')).toBeVisible();
  await expect(draftTitles(page)).toHaveText([
    'Sans titre',
    'Atelier de fin d’hiver',
    'Nouvelle collection Opaline',
  ]);

  await page
    .getByRole('listitem')
    .filter({ hasText: 'Sans titre' })
    .getByRole('link', { name: 'Reprendre' })
    .click();
  await expect(page).toHaveURL(POST_ADDRESS);
  const content = page.getByRole('textbox', { name: 'Contenu' });
  await expect(content).toHaveValue(EDITOR_TEXT);

  // The toolbar inserts an emoji at the cursor, then gives the focus back to the text.
  await content.press('End');
  await page.getByRole('button', { name: 'Insérer un emoji' }).click();
  await page.getByRole('button', { name: 'étincelles' }).click();
  await expect(content).toHaveValue(`${EDITOR_TEXT} ✨`);
  await expect(content).toBeFocused();

  // The "Créer un fil" dialog adds a reply, which the draft saves and keeps after a reload.
  const createThread = page.getByRole('button', { name: 'Créer un fil' });
  await createThread.click();
  const threadDialog = page.getByRole('dialog', { name: 'Créer un fil' });
  await threadDialog.getByRole('textbox', { name: 'Réponse 1' }).fill(THREAD_REPLY);
  expect(await findAxeViolations(page)).toEqual([]);
  await threadDialog.getByRole('button', { name: 'Insérer le fil' }).click();
  await expect(threadDialog).toBeHidden();
  const editThread = page.getByRole('button', { name: 'Modifier le fil' });
  await expect(editThread).toBeFocused();
  await expect(page.getByText('2 messages enchaînés, publiés en fil sur X')).toBeVisible();
  await expect.poll(() => readThread(request, page.url())).toEqual([THREAD_REPLY]);
  await page.reload();
  await expect(page.getByText(THREAD_REPLY)).toBeVisible();
});
