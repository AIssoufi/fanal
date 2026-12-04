import { expect, type Page, test } from '@playwright/test';

import { type AppPage, type E2eAccount, PROFILE_LINK, SIDEBAR_ENTRIES } from './constants';
import {
  expectPageShown,
  findAxeViolations,
  getNavigation,
  signInThroughApi,
  signUpThroughApi,
} from './utils';

/** Account of the profile journey, new in the empty database of the run. */
const PROFILE_ACCOUNT = {
  name: 'Inès Morel',
  email: 'ines@atelier-morel.fr',
  password: 'Atelier2026',
  workspaceName: 'Atelier Morel',
} as const satisfies E2eAccount;

/** Account of the sign-out from the sidebar, new in the empty database of the run. */
const SIDEBAR_ACCOUNT = {
  name: 'Hugo Lefèvre',
  email: 'hugo@ceramique-lefevre.fr',
  password: 'Ceramique2026',
  workspaceName: 'Céramique Lefèvre',
} as const satisfies E2eAccount;

/** Name that the journey gives the profile. */
const NEW_NAME = 'Inès Morel-Dupont';

/** Time zone that the journey picks, and its label in the menu. */
const NEW_TIME_ZONE = { value: 'Indian/Comoro', label: 'Indian/Comoro (UTC+3)' } as const;

/** Password that the journey sets, which follows the rules of the API. */
const NEW_PASSWORD = 'Atelier2027';

/** The profile page, without the name of the link, which changes with the profile. */
const PROFILE_PAGE = {
  path: PROFILE_LINK.path,
  title: PROFILE_LINK.title,
  documentTitle: PROFILE_LINK.documentTitle,
} as const satisfies AppPage;

/** Sign-in page, without any page to come back to. */
const LOGIN_PAGE = {
  path: '/connexion',
  title: 'Se connecter',
  documentTitle: 'Fanal, connexion',
} as const satisfies AppPage;

/** Dashboard, where the app goes after a sign-in. */
const DASHBOARD_PAGE = SIDEBAR_ENTRIES[0];

/**
 * Finds the main region of the page, which holds the cards of the profile.
 *
 * @param page Page of the browser.
 * @returns The main region.
 */
function getMain(page: Page) {
  return page.getByRole('main');
}

test.describe('Profile', () => {
  test('renames, changes the password, which closes the other sessions, then signs out', async ({
    page,
    browser,
    request,
  }) => {
    await signUpThroughApi({ request, account: PROFILE_ACCOUNT });
    await signInThroughApi({ page, account: PROFILE_ACCOUNT });
    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await signInThroughApi({ page: otherPage, account: PROFILE_ACCOUNT });

    await test.step('shows the profile of the account', async () => {
      await page.goto(PROFILE_PAGE.path);

      await expectPageShown({ page, destination: PROFILE_PAGE });
      await expect(getMain(page).getByLabel('Prénom et nom')).toHaveValue(PROFILE_ACCOUNT.name);
      await expect(getMain(page).getByLabel('Adresse e-mail')).toHaveValue(PROFILE_ACCOUNT.email);
      await expect(getMain(page).getByText(/^Session ouverte sur cet ordinateur/)).toBeVisible();
      expect(await findAxeViolations(page)).toEqual([]);
    });

    await test.step('saves a new name and time zone with the Enter key', async () => {
      await getMain(page).getByLabel('Prénom et nom').fill(NEW_NAME);
      await getMain(page).getByLabel('Fuseau horaire').selectOption(NEW_TIME_ZONE.value);
      await getMain(page).getByLabel('Adresse e-mail').press('Enter');

      await expect(getMain(page).getByText('Modifications enregistrées')).toBeVisible();
      await expect(
        getNavigation(page).getByRole('link', { name: `${NEW_NAME}, Mon profil` }),
      ).toBeVisible();
    });

    await test.step('keeps the new values through a reload', async () => {
      await page.reload();

      await expectPageShown({ page, destination: PROFILE_PAGE });
      await expect(getMain(page).getByLabel('Prénom et nom')).toHaveValue(NEW_NAME);
      await expect(getMain(page).getByLabel('Fuseau horaire')).toHaveValue(NEW_TIME_ZONE.value);
      await expect(getMain(page).getByLabel('Fuseau horaire').locator('option:checked')).toHaveText(
        NEW_TIME_ZONE.label,
      );
    });

    await test.step('refuses a wrong current password', async () => {
      await getMain(page).getByRole('button', { name: 'Modifier le mot de passe' }).click();
      await expect(getMain(page).getByLabel('Mot de passe actuel')).toBeFocused();
      await getMain(page).getByLabel('Mot de passe actuel').fill('Inconnu2026');
      await getMain(page).getByLabel('Nouveau mot de passe').fill(NEW_PASSWORD);
      await getMain(page).getByRole('button', { name: 'Mettre à jour' }).click();

      await expect(getMain(page).getByText('Mot de passe actuel incorrect.')).toBeVisible();
    });

    await test.step('changes the password, and keeps this session', async () => {
      await getMain(page).getByLabel('Mot de passe actuel').fill(PROFILE_ACCOUNT.password);
      await getMain(page).getByRole('button', { name: 'Mettre à jour' }).click();

      await expect(getMain(page).getByText('Mot de passe mis à jour à l’instant.')).toBeVisible();
      await expect(
        getMain(page).getByRole('button', { name: 'Modifier le mot de passe' }),
      ).toBeFocused();

      await page.reload();
      await expectPageShown({ page, destination: PROFILE_PAGE });
    });

    await test.step('sends the other browser back to the sign-in page', async () => {
      await otherPage.goto(PROFILE_PAGE.path);

      await expect(otherPage).toHaveURL(/^[^?]*\/connexion\?retour=/);
      await expect(
        otherPage.getByRole('heading', { level: 1, name: LOGIN_PAGE.title }),
      ).toBeVisible();
    });

    await otherContext.close();

    await test.step('signs out from the "Session" card', async () => {
      await getMain(page).getByRole('button', { name: 'Se déconnecter' }).click();

      await expectPageShown({ page, destination: LOGIN_PAGE });
      await expect(page.getByRole('navigation')).toHaveCount(0);
    });

    await test.step('stays signed out through a reload', async () => {
      await page.goto(PROFILE_PAGE.path);

      await expect(page).toHaveURL(/^[^?]*\/connexion\?retour=/);
    });

    await test.step('signs in with the new password only', async () => {
      await page.goto(LOGIN_PAGE.path);
      await page.getByLabel('Adresse e-mail').fill(PROFILE_ACCOUNT.email);
      await page.getByLabel('Mot de passe', { exact: true }).fill(PROFILE_ACCOUNT.password);
      await page.getByRole('button', { name: 'Se connecter' }).click();
      await expect(page.getByRole('alert')).toHaveText('Adresse e-mail ou mot de passe incorrect.');

      await page.getByLabel('Mot de passe', { exact: true }).fill(NEW_PASSWORD);
      await page.getByRole('button', { name: 'Se connecter' }).click();

      await expectPageShown({ page, destination: DASHBOARD_PAGE });
      await expect(
        getNavigation(page).getByRole('link', { name: `${NEW_NAME}, Mon profil` }),
      ).toBeVisible();
    });
  });

  test('signs out from the button of the sidebar', async ({ page, request }) => {
    await signUpThroughApi({ request, account: SIDEBAR_ACCOUNT });
    await signInThroughApi({ page, account: SIDEBAR_ACCOUNT });
    await page.goto(DASHBOARD_PAGE.path);
    await expectPageShown({ page, destination: DASHBOARD_PAGE });

    await getNavigation(page).getByRole('button', { name: 'Se déconnecter' }).click();

    await expectPageShown({ page, destination: LOGIN_PAGE });
    // The home page is where a sign-in leads anyway: the sign-in page keeps no `retour` for it.
    await page.goto(DASHBOARD_PAGE.path);
    await expectPageShown({ page, destination: LOGIN_PAGE });
  });
});
