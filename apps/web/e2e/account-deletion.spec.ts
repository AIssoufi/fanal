import { expect, type Page, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import { API_URL, WEB_URL } from './servers';
import { findAxeViolations, getNavigation, signInThroughApi, signUpThroughApi } from './utils';

/** Account that the journey deletes, alone in its workspace. */
const DELETED_ACCOUNT = {
  name: 'Salomé Vidal',
  email: 'salome@atelier-vidal.fr',
  password: 'Girandole2026',
  workspaceName: 'Atelier Vidal',
} as const satisfies E2eAccount;

/** Account whose deletion never reaches the server: it still exists at the end. */
const KEPT_ACCOUNT = {
  name: 'Basile Garnier',
  email: 'basile@atelier-garnier.fr',
  password: 'Photophore2026',
  workspaceName: 'Atelier Garnier',
} as const satisfies E2eAccount;

/** Time that outlives an access token, 15 minutes, for `page.clock`: the app then renews it. */
const PAST_ACCESS_TOKEN = '20:00';

/** What goes with an account whose workspace has no other member, in the order of the dialog. */
const DELETED_LINES = [
  'Votre nom, votre adresse e-mail et votre mot de passe',
  'Vos sessions ouvertes, sur tous vos appareils',
  `L’espace ${DELETED_ACCOUNT.workspaceName}, dont personne d’autre ne fait partie : ses publications, ses médias et ses comptes connectés`,
  'Ses publications programmées, qui ne partiront pas',
];

/** Screen of a small phone, too short for the whole dialog. */
const SMALL_PHONE = { width: 375, height: 667 };

/** Status of a request that the API refuses to a signed-in user. */
const FORBIDDEN_STATUS = 403;

/**
 * Finds the confirmation of the deletion.
 *
 * @param page Page of the browser, on the profile.
 * @returns The dialog, open or not.
 */
function getConfirmation(page: Page) {
  return page.getByRole('dialog', { name: /^Supprimer votre compte/u });
}

test('deletes the account of a member alone in their workspace', async ({
  page,
  browser,
  request,
}) => {
  await signUpThroughApi({ request, account: DELETED_ACCOUNT });
  await signInThroughApi({ page, account: DELETED_ACCOUNT });
  const otherContext = await browser.newContext({ baseURL: WEB_URL });
  const otherPage = await otherContext.newPage();
  await signInThroughApi({ page: otherPage, account: DELETED_ACCOUNT });
  const openButton = page.getByRole('button', { name: 'Supprimer mon compte' });
  const dialog = getConfirmation(page);
  const password = dialog.getByLabel('Mot de passe', { exact: true });
  const confirm = dialog.getByRole('button', { name: 'Supprimer définitivement' });

  await test.step('says what goes before asking who the member is', async () => {
    await page.goto('/profil');
    await openButton.click();

    await expect(dialog.getByRole('heading', { name: /^Supprimer votre compte/u })).toBeFocused();
    await expect(dialog.getByRole('listitem')).toHaveText(DELETED_LINES);
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('changes nothing when the member keeps their account', async () => {
    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(openButton).toBeFocused();
  });

  await test.step('refuses a wrong password, and deletes nothing', async () => {
    await openButton.press('Enter');
    await password.fill('Inconnu2026');
    await password.press('Enter');

    await expect(dialog.getByText('Mot de passe incorrect. Rien n’est supprimé.')).toBeVisible();
    await expect(password).toBeFocused();
    await expect(password).toHaveValue('');
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('shows a failure in full on a phone, where the dialog scrolls', async () => {
    const desktop = page.viewportSize();
    await page.setViewportSize(SMALL_PHONE);
    await page.route('**/me/deletion', (route) => route.abort());
    await password.fill(DELETED_ACCOUNT.password);
    await password.press('Enter');

    await expect(dialog.getByRole('alert')).toHaveText(
      'Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
    );
    await expect(dialog.getByRole('alert')).toBeInViewport({ ratio: 1 });
    await page.unroute('**/me/deletion');
    if (desktop !== null) {
      await page.setViewportSize(desktop);
    }
  });

  await test.step('deletes the account with the right password', async () => {
    await password.fill(DELETED_ACCOUNT.password);
    await confirm.click();

    await expect(page).toHaveURL('/connexion');
    await expect(page.getByText('Compte supprimé')).toBeVisible();
    await expect(page.getByText('Vos sessions sont fermées sur tous vos appareils.')).toBeVisible();
    await expect(getNavigation(page)).toHaveCount(0);
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('closes the session of the other browser', async () => {
    await otherPage.goto('/profil');

    await expect(otherPage).toHaveURL(/\/connexion\?retour=/u);
    await otherContext.close();
  });

  await test.step('refuses to sign in, as for an unknown address', async () => {
    await page.getByLabel('Adresse e-mail').fill(DELETED_ACCOUNT.email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(DELETED_ACCOUNT.password);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page.getByRole('alert')).toHaveText('Adresse e-mail ou mot de passe incorrect.');
  });
});

test('never says that an account is deleted when nothing confirmed it', async ({
  page,
  request,
}) => {
  await signUpThroughApi({ request, account: KEPT_ACCOUNT });
  await signInThroughApi({ page, account: KEPT_ACCOUNT });
  await page.clock.install();
  const dialog = getConfirmation(page);

  await test.step('gets no answer from a server out of reach', async () => {
    await page.goto('/profil');
    await page.getByRole('button', { name: 'Supprimer mon compte' }).click();
    await page.route('**/me/deletion', (route) => route.abort());
    await dialog.getByLabel('Mot de passe', { exact: true }).fill(KEPT_ACCOUNT.password);
    await dialog.getByRole('button', { name: 'Supprimer définitivement' }).click();

    await expect(dialog.getByRole('alert')).toHaveText(
      'Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.',
    );
  });

  await test.step('asks to check the deletion once the session is over', async () => {
    await page.request.post(`${API_URL}/auth/logout`);
    await page.clock.fastForward(PAST_ACCESS_TOKEN);
    await page.unroute('**/me/deletion');
    await dialog.getByRole('button', { name: 'Supprimer définitivement' }).click();

    await expect(page).toHaveURL('/connexion');
    const message = page.getByRole('status').filter({ hasText: 'Suppression à vérifier' });
    await expect(message).toBeFocused();
    await expect(message).toContainText('Connectez-vous pour vérifier.');
    await expect(page.getByText('Compte supprimé')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('opens the account, which still exists', async () => {
    await page.getByLabel('Adresse e-mail').fill(KEPT_ACCOUNT.email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(KEPT_ACCOUNT.password);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page).toHaveURL('/');
    await expect(getNavigation(page)).toBeVisible();
  });
});

test('never deletes the shared demo account', async ({ page }) => {
  await test.step('offers no button on the profile of the demo', async () => {
    await page.goto('/connexion');
    await page.getByRole('button', { name: 'Essayer la démo' }).click();
    await expect(page).toHaveURL('/');
    await getNavigation(page).getByRole('link', { name: 'Visiteur Démo, Mon profil' }).click();

    await expect(
      page.getByText(/^Compte de démonstration partagé\s: il ne se supprime pas/u),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Supprimer mon compte' })).toHaveCount(0);
  });

  await test.step('refuses a direct call to the API', async () => {
    const session = await page.request.post(`${API_URL}/auth/demo`);
    const { access_token: accessToken } = (await session.json()) as { access_token: string };
    const response = await page.request.post(`${API_URL}/me/deletion`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { password: null },
    });

    expect(response.status()).toBe(FORBIDDEN_STATUS);
    expect(await response.json()).toMatchObject({
      type: expect.stringContaining('demo-account-locked'),
    });
  });
});
