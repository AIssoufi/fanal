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

/** Address of the accounts page once the network sent the browser back with an account. */
const CONNECTED_PAGE =
  /\/comptes\?connecte=[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/u;

test('connects a LinkedIn page through the Simulator, then lists it', async ({ page }) => {
  await signInThroughApi({ page, account: ACCOUNTS_ACCOUNT });
  const main = page.getByRole('main');

  await test.step('shows a workspace without accounts', async () => {
    await page.goto('/comptes');

    await expect(main.getByRole('heading', { level: 2, name: 'Comptes connectés' })).toBeVisible();
    await expect(main.getByText('Aucun compte')).toBeVisible();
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
    await authorize.getByRole('button', { name: 'Continuer vers LinkedIn' }).click();

    // The browser leaves for the Simulator, whose page sends it to the callback of the API.
    await expect(page).toHaveURL(CONNECTED_PAGE);
    const done = page.getByRole('dialog', { name: 'C’est fait' });
    await expect(done.getByText('Compte LinkedIn ajouté')).toBeFocused();
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('lists the page once the dialog is closed', async () => {
    await page.getByRole('button', { name: 'Retour aux comptes' }).click();

    await expect(page).toHaveURL(`${WEB_URL}/comptes`);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(main.getByText('1 compte, à jour')).toBeVisible();
    const card = main.getByRole('article', { name: ACCOUNTS_ACCOUNT.workspaceName });
    await expect(card.getByText('LinkedIn · Page entreprise')).toBeVisible();
    await expect(card.getByText('Connecté')).toBeVisible();
  });
});
