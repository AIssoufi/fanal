import { expect, test } from '@playwright/test';

import { NAVIGATION_ACCOUNT } from './constants';
import { WEB_URL } from './servers';
import { findAxeViolations, signInThroughApi } from './utils';

/**
 * Admin of the accounts journey: the account of the navigation journeys, whose workspace starts
 * without social accounts. A new account would reach the limit of sign-ups by address of the API,
 * and no other journey reads the accounts that this one connects.
 */
const ACCOUNTS_ACCOUNT = NAVIGATION_ACCOUNT;

/** Pattern of an id of the API, a UUID. */
const ID = '[\\da-f]{8}-[\\da-f]{4}-[\\da-f]{4}-[\\da-f]{4}-[\\da-f]{12}';

/** Address of the settings of an account. */
const SETTINGS_PAGE = new RegExp(`/comptes/${ID}$`, 'u');

/** Name of the page in Fanal once the journey renamed it. */
const NEW_NAME = 'Lumen Pro';

/** Toast once the page is disconnected, with its no-break space. */
const DISCONNECTED = 'Compte déconnecté\u00a0: Fanal ne publie plus sur ce compte.';

/** Address of the accounts page once the network sent the browser back with an account. */
const CONNECTED_PAGE =
  /\/comptes\?connecte=[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/u;

test('connects a LinkedIn page, changes its settings, then disconnects it', async ({ page }) => {
  await signInThroughApi({ page, account: ACCOUNTS_ACCOUNT });
  const main = page.getByRole('main');

  await test.step('shows a workspace without accounts', async () => {
    await page.goto('/comptes');

    await expect(main.getByRole('heading', { level: 2, name: 'Comptes connectés' })).toBeVisible();
    await expect(main.getByText('Aucun compte connecté')).toBeVisible();
    await expect(main.getByRole('article')).toHaveCount(0);
  });

  await test.step('picks LinkedIn, then reads what Fanal may do', async () => {
    await main.getByRole('button', { name: 'Connecter un compte' }).click();
    const dialog = page.getByRole('dialog', { name: 'Connecter un compte' });
    await expect(dialog.getByText('ÉTAPE 1 SUR 2')).toBeVisible();
    await expect(
      dialog.getByText(
        `Choisissez le réseau du compte à ajouter à l’espace ${ACCOUNTS_ACCOUNT.workspaceName}.`,
      ),
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'LinkedIn Page entreprise ou profil' }).click();
    await expect(
      dialog.getByRole('button', { name: 'LinkedIn Page entreprise ou profil', pressed: true }),
    ).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
    await dialog.getByRole('button', { name: 'Continuer' }).click();

    const authorize = page.getByRole('dialog', { name: 'Autoriser Fanal' });
    await expect(authorize.getByRole('list', { name: 'Fanal ne pourra pas' })).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('goes through the network, and comes back with the page connected', async () => {
    const authorize = page.getByRole('dialog', { name: 'Autoriser Fanal' });
    await authorize.getByRole('button', { name: 'Connecter le compte' }).click();

    // The browser leaves for the Simulator, whose page sends it to the callback of the API.
    await expect(page).toHaveURL(CONNECTED_PAGE);
    const done = page.getByRole('dialog', { name: 'C’est fait' });
    await expect(done.getByText('Compte LinkedIn connecté')).toBeFocused();
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('lists the page once the dialog is closed', async () => {
    await page.getByRole('button', { name: 'Retour aux comptes' }).click();

    await expect(page).toHaveURL(`${WEB_URL}/comptes`);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(main.getByText('1 compte connecté')).toBeVisible();
    const card = main.getByRole('article', { name: ACCOUNTS_ACCOUNT.workspaceName });
    await expect(card.getByText('LinkedIn · Page entreprise')).toBeVisible();
    await expect(card.getByText('Connecté')).toBeVisible();
  });

  await test.step('changes the settings of the page, then closes back to its card', async () => {
    const card = main.getByRole('article', { name: ACCOUNTS_ACCOUNT.workspaceName });
    await card.getByRole('link', { name: 'Paramètres' }).click();

    await expect(page).toHaveURL(SETTINGS_PAGE);
    await expect(page).toHaveTitle('Fanal, paramètres du compte');
    const dialog = page.getByRole('dialog', { name: 'Paramètres du compte' });
    await expect(dialog).toHaveAccessibleDescription(
      `LinkedIn · ${ACCOUNTS_ACCOUNT.workspaceName} · Page entreprise`,
    );
    await dialog.getByRole('textbox', { name: 'Nom affiché dans Fanal' }).fill(NEW_NAME);
    await dialog.getByLabel('Heure du nouveau créneau').fill('18:00');
    await dialog.getByLabel('Heure du nouveau créneau').press('Enter');
    await dialog.getByLabel('Heure du nouveau créneau').fill('09:30');
    await dialog.getByRole('button', { name: 'Ajouter un créneau' }).click();
    await expect(dialog.getByRole('listitem')).toHaveText(['09 h 30', '18 h 00']);
    await dialog
      .getByRole('textbox', { name: 'Signature ajoutée à la fin des publications' })
      .fill('À bientôt');
    await dialog
      .getByRole('checkbox', {
        name: 'Faire valider les publications des rédacteurs sur ce compte',
      })
      .check();
    expect(await findAxeViolations(page)).toEqual([]);

    await dialog.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(dialog.getByRole('status')).toHaveText('Modifications enregistrées');
    await dialog.getByRole('button', { name: 'Fermer' }).last().click();
    await expect(page).toHaveURL(`${WEB_URL}/comptes`);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveTitle('Fanal, comptes');
    const renamed = main.getByRole('article', { name: NEW_NAME });
    await expect(renamed.getByRole('link', { name: 'Paramètres' })).toBeFocused();
  });

  await test.step('opens the settings again from their address, as saved', async () => {
    await page.goBack();

    const dialog = page.getByRole('dialog', { name: 'Paramètres du compte' });
    await expect(dialog.getByRole('textbox', { name: 'Nom affiché dans Fanal' })).toHaveValue(
      NEW_NAME,
    );
    await expect(dialog.getByRole('listitem')).toHaveText(['09 h 30', '18 h 00']);
    await expect(
      dialog.getByRole('checkbox', {
        name: 'Faire valider les publications des rédacteurs sur ce compte',
      }),
    ).toBeChecked();
  });

  await test.step('disconnects the page, back to the title of an empty list', async () => {
    const dialog = page.getByRole('dialog', { name: 'Paramètres du compte' });
    await dialog.getByRole('button', { name: 'Déconnecter' }).click();

    await expect(
      dialog.getByText(
        'Aucune publication n’est programmée sur ce compte. Les statistiques passées sont ' +
          'conservées.',
      ),
    ).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Garder le compte' })).toBeFocused();
    expect(await findAxeViolations(page)).toEqual([]);

    await dialog.getByRole('button', { name: 'Oui, déconnecter' }).click();

    await expect(page).toHaveURL(`${WEB_URL}/comptes`);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(main.getByRole('heading', { level: 1, name: 'Comptes et équipe' })).toBeFocused();
    const toast = page.getByText(DISCONNECTED);
    await expect(toast).toBeVisible();
    // Playwright reads any space as a plain one: only the raw text shows the no-break space.
    expect(await toast.textContent()).toBe(DISCONNECTED);
    await expect(main.getByText('Aucun compte connecté')).toBeVisible();
    await expect(main.getByRole('article')).toHaveCount(0);
  });

  await test.step('no longer finds the page once the list is read again', async () => {
    await page.goto('/comptes');

    await expect(main.getByText('Aucun compte connecté')).toBeVisible();
    await expect(main.getByRole('article')).toHaveCount(0);
  });
});
