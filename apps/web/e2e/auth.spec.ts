import { expect, test } from '@playwright/test';

import { type AppPage, type E2eAccount, SIDEBAR_ENTRIES, SUB_PAGES } from './constants';
import { expectPageShown, findAxeViolations, getNavigation } from './utils';

/** Account that the journey signs up through the screens, new in the empty database of the run. */
const NEW_ACCOUNT = {
  name: 'Léa Garnier',
  email: 'lea@atelier-garnier.fr',
  password: 'Verrerie2026',
  workspaceName: 'Atelier Garnier',
} as const satisfies E2eAccount;

/** Accounts page, where the app goes once the account is created. */
const ACCOUNTS_PAGE = SIDEBAR_ENTRIES[4];

/** Week view of the calendar, the page asked for before signing in. */
const CALENDAR_WEEK_PAGE = SUB_PAGES[0];

/** Sign-in page, holding the page asked for in its `retour` parameter. */
const LOGIN_PAGE = {
  path: `/connexion?retour=${encodeURIComponent(CALENDAR_WEEK_PAGE.path)}`,
  title: 'Se connecter',
  documentTitle: 'Fanal, connexion',
} as const satisfies AppPage;

test.describe('Sign-up and sign-in', () => {
  test('signs up, then signs in again in another browser, back to the page asked for', async ({
    page,
    browser,
  }) => {
    await test.step('signs up, the terms in a new tab, then lands on the accounts page', async () => {
      await page.goto('/inscription');
      await page.getByLabel('Prénom et nom').fill(NEW_ACCOUNT.name);
      await page.getByLabel('E-mail professionnel').fill(NEW_ACCOUNT.email);
      await page.getByLabel('Mot de passe', { exact: true }).fill(NEW_ACCOUNT.password);
      await page.getByLabel('Nom de votre marque ou entreprise').fill(NEW_ACCOUNT.workspaceName);
      const termsBox = page.getByRole('checkbox', { name: /^J’accepte les conditions/ });
      const [legalNotice] = await Promise.all([
        page.waitForEvent('popup'),
        page.getByRole('link', { name: 'conditions d’utilisation (nouvel onglet)' }).click(),
      ]);
      await expect(legalNotice).toHaveURL(/\/mentions-legales#conditions$/u);
      await legalNotice.close();
      await expect(termsBox).not.toBeChecked();
      await expect(page.getByLabel('Prénom et nom')).toHaveValue(NEW_ACCOUNT.name);
      await termsBox.check();
      await page.getByRole('button', { name: 'Créer mon compte' }).click();

      await expectPageShown({ page, destination: ACCOUNTS_PAGE });
      await expect(getNavigation(page).getByText(NEW_ACCOUNT.workspaceName)).toBeVisible();
      await expect(
        getNavigation(page).getByRole('link', { name: `${NEW_ACCOUNT.name}, Mon profil` }),
      ).toBeVisible();
    });

    await test.step('keeps the session through a reload, from the cookie', async () => {
      await page.reload();

      await expectPageShown({ page, destination: ACCOUNTS_PAGE });
      await expect(getNavigation(page).getByText(NEW_ACCOUNT.workspaceName)).toBeVisible();
    });

    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();

    await test.step('sends another browser to the sign-in page, keeping the page', async () => {
      await otherPage.goto(CALENDAR_WEEK_PAGE.path);

      await expectPageShown({ page: otherPage, destination: LOGIN_PAGE });
      await expect(getNavigation(otherPage)).toHaveCount(0);
      expect(await findAxeViolations(otherPage)).toEqual([]);
    });

    await test.step('signs in and opens the page asked for', async () => {
      await otherPage.getByLabel('Adresse e-mail').fill(NEW_ACCOUNT.email);
      await otherPage.getByLabel('Mot de passe', { exact: true }).fill(NEW_ACCOUNT.password);
      await otherPage.getByRole('button', { name: 'Se connecter' }).click();

      await expectPageShown({ page: otherPage, destination: CALENDAR_WEEK_PAGE });
      await expect(getNavigation(otherPage).getByText(NEW_ACCOUNT.workspaceName)).toBeVisible();
    });

    await otherContext.close();
  });

  test('refuses a wrong password, and stays on the sign-in page', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill('personne@atelier-garnier.fr');
    await page.getByLabel('Mot de passe', { exact: true }).fill('Inconnu2026');
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page.getByRole('alert')).toHaveText('Adresse e-mail ou mot de passe incorrect.');
    await expect(page).toHaveURL('/connexion');
  });

  test('tells that the sign-in with Google is off, and keeps the form at hand', async ({
    page,
  }) => {
    await page.goto(LOGIN_PAGE.path);
    await page.getByRole('button', { name: 'Continuer avec Google' }).click();

    await expect(
      page.getByText(
        'La connexion avec Google n’est pas disponible pour le moment. Connectez-vous avec votre e-mail.',
      ),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continuer avec Google' })).toBeEnabled();
    await expect(page.getByLabel('Adresse e-mail')).toBeVisible();
    await expect(page).toHaveURL(LOGIN_PAGE.path);
  });

  test('tells that an unknown invitation link no longer works, and leads back to the sign-in', async ({
    page,
  }) => {
    await page.goto('/invitation?jeton=lien-inconnu');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Ce lien d’invitation ne fonctionne plus' }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Fanal, invitation');
    expect(await findAxeViolations(page)).toEqual([]);
    await page.getByRole('link', { name: 'Retour à la connexion', exact: true }).click();
    await expect(page).toHaveURL('/connexion');
  });

  test('opens the legal pages from the sign-in, then comes back', async ({ page }) => {
    await page.goto('/connexion');
    const legalLinks = page.getByRole('navigation', { name: 'Informations légales' });

    await legalLinks.getByRole('link', { name: 'Mentions légales' }).click();

    await expect(page).toHaveURL('/mentions-legales');
    await expect(page).toHaveTitle('Fanal, mentions légales');
    await expect(page.getByRole('heading', { level: 1, name: 'Mentions légales' })).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
    await page
      .getByRole('region', { name: 'Données personnelles' })
      .getByRole('link', { name: 'politique de confidentialité' })
      .click();
    await expect(page).toHaveURL('/confidentialite');
    await expect(page).toHaveTitle('Fanal, confidentialité');
    expect(await findAxeViolations(page)).toEqual([]);
    await page.getByRole('link', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL('/connexion');
  });
});
