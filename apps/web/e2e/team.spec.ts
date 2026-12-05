import { expect, type Locator, type Page, test } from '@playwright/test';

import { type AppPage, NAVIGATION_ACCOUNT } from './constants';
import { expectPageShown, findAxeViolations, signInThroughApi } from './utils';

/**
 * Admin of the team journey: the account of the navigation journeys, alone in its workspace. The
 * invitation leaves its team as it is, and a new account would reach the limit of sign-ups by
 * address of the API.
 */
const TEAM_ACCOUNT = NAVIGATION_ACCOUNT;

/** Address that the journey invites. */
const GUEST_EMAIL = 'lea@maisonlumen.fr';

/** The Accounts page, with the team. */
const ACCOUNTS_PAGE = {
  path: '/comptes',
  title: 'Comptes et équipe',
  documentTitle: 'Fanal, comptes',
} as const satisfies AppPage;

/**
 * Finds the team section of the page, apart from the connected accounts above it.
 *
 * @param page Page of the browser, on the accounts page.
 * @returns The section « Équipe ».
 */
function getTeam(page: Page): Locator {
  return page
    .getByRole('main')
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'Équipe' }) });
}

test.describe('Team', () => {
  test('lists the admin alone, then invites a viewer', async ({ page }) => {
    await signInThroughApi({ page, account: TEAM_ACCOUNT });
    const main = page.getByRole('main');

    await test.step('shows the team of the workspace', async () => {
      await page.goto(ACCOUNTS_PAGE.path);

      await expectPageShown({ page, destination: ACCOUNTS_PAGE });
      // The closed dialog holds the same line, under its title.
      await expect(main.getByText('Espace de travail Maison Lumen').first()).toBeVisible();
      await expect(getTeam(page).getByRole('listitem')).toHaveText([
        `CR${TEAM_ACCOUNT.name}${TEAM_ACCOUNT.email}AdministrateurPublie sans validation`,
      ]);
      expect(await findAxeViolations(page)).toEqual([]);
    });

    await test.step('refuses the address of a member', async () => {
      await main.getByRole('button', { name: 'Inviter un membre' }).click();
      const dialog = page.getByRole('dialog', { name: 'Inviter un membre' });
      await expect(dialog.getByLabel('Adresse e-mail')).toBeFocused();
      await dialog.getByLabel('Adresse e-mail').fill(TEAM_ACCOUNT.email);
      await dialog.getByRole('button', { name: 'Envoyer l’invitation' }).click();

      await expect(dialog.getByText('Cette personne fait déjà partie de l’équipe.')).toBeVisible();
    });

    await test.step('invites a viewer, who joins once they accept', async () => {
      const dialog = page.getByRole('dialog', { name: 'Inviter un membre' });
      await dialog.getByLabel('Adresse e-mail').fill(GUEST_EMAIL);
      await dialog.getByRole('radio', { name: 'Lecteur' }).check();
      await expect(
        dialog.getByRole('checkbox', { name: 'Faire valider ses publications avant envoi' }),
      ).toHaveCount(0);
      await dialog.getByLabel('Adresse e-mail').press('Enter');

      const sent = page.getByRole('dialog', { name: 'C’est envoyé' });
      await expect(sent.getByText(`Invitation envoyée à ${GUEST_EMAIL}`)).toBeFocused();
      await expect(sent.getByText(/^Rôle lecteur\./)).toBeVisible();
      expect(await findAxeViolations(page)).toEqual([]);
      await sent.getByRole('button', { name: 'Terminer' }).click();

      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(getTeam(page).getByRole('listitem')).toHaveCount(1);
    });
  });
});
