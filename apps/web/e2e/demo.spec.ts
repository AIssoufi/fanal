import { expect, type Page, test } from '@playwright/test';

import { API_URL } from './servers';
import { findAxeViolations, getNavigation } from './utils';

/** Sentence of the box of the demo, from the Login mockup. */
const DEMO_DESCRIPTION =
  'Entrez dans l’espace Maison Lumen avec le compte de démonstration. Il est partagé entre les visiteurs et revient à zéro chaque nuit.';

/** Sentence of the banner of the demo, from the DemoAccess mockup. */
const BANNER_MESSAGE =
  'Démo partagée : les autres visiteurs voient vos changements, et tout revient à zéro chaque nuit.';

/** Sentence of the connected accounts in the demo, from the DemoRoles mockup. */
const LOCKED_ACCOUNTS_MESSAGE =
  'Compte de démonstration partagé : les réseaux connectés ne se changent pas.';

/** Sentence of the team in the demo, from the DemoRoles mockup. */
const LOCKED_TEAM_MESSAGE =
  'Compte de démonstration partagé : les rôles ne se changent pas, et aucun membre ne peut être ajouté ni retiré.';

/** Viewport of a phone, as the journeys at the two sizes. */
const PHONE_VIEWPORT = { width: 390, height: 844 };

/** Requests to the API but its `/auth` routes, which a reset of the demo makes refuse the token. */
const SIGNED_IN_REQUESTS = new RegExp(`^${API_URL}/(?!auth/)`, 'u');

/**
 * Opens the demo from the sign-in page, as a visitor does, and waits for the dashboard.
 *
 * @param page Page of the journey.
 */
async function openDemo(page: Page) {
  await page.goto('/connexion');
  await page.getByRole('button', { name: 'Essayer la démo' }).click();
  await expect(page).toHaveURL('/');
}

test('opens the shared demo from the sign-in page, without an account', async ({ page }) => {
  const box = page.getByRole('region', { name: 'Découvrir sans compte' });

  await test.step('offers the demo under the sign-in form', async () => {
    await page.goto('/connexion');

    await expect(box.getByText(DEMO_DESCRIPTION)).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('opens the dashboard of Maison Lumen as Visiteur Démo', async () => {
    await box.getByRole('button', { name: 'Essayer la démo' }).click();

    await expect(page).toHaveURL('/');
    await expect(page).toHaveTitle('Fanal, tableau de bord');
    await expect(page.getByRole('heading', { level: 1, name: 'Bonjour Visiteur' })).toBeVisible();
    await expect(getNavigation(page).getByText('Maison Lumen')).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
  });
});

test('signals the demo on every page, and locks its profile, its accounts and its team', async ({
  page,
}) => {
  const banner = page.getByRole('note', { name: 'Démo' });

  await test.step('shows the banner above the dashboard and the calendar', async () => {
    await openDemo(page);

    await expect(banner.getByText(BANNER_MESSAGE)).toBeVisible();
    await expect(banner.getByRole('link', { name: 'Créer mon compte' })).toBeVisible();
    await getNavigation(page)
      .getByRole('link', { name: /^Calendrier/u })
      .click();
    await expect(page).toHaveURL(/\/calendrier/u);
    await expect(banner).toBeVisible();
  });

  await test.step('locks the address and the password on the profile', async () => {
    await page.goto('/profil');

    const main = page.getByRole('main');
    await expect(main.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveAttribute(
      'readonly',
      '',
    );
    await expect(main.getByRole('heading', { name: 'Votre accès à la démo' })).toBeVisible();
    await expect(main.getByText(/^Dans la démo depuis \d{2} h \d{2}\. /u)).toBeVisible();
    await expect(main.getByRole('button', { name: 'Modifier le mot de passe' })).toHaveCount(0);
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('shows the accounts and the team without a way to change them', async () => {
    await page.goto('/comptes');

    const main = page.getByRole('main');
    await expect(main.getByText(LOCKED_ACCOUNTS_MESSAGE)).toBeVisible();
    await expect(main.getByText(LOCKED_TEAM_MESSAGE)).toBeVisible();
    await expect(main.getByRole('article')).toHaveCount(5);
    for (const name of ['Connecter un compte', 'Reconnecter', 'Inviter un membre']) {
      await expect(main.getByRole('button', { name })).toHaveCount(0);
    }
    await expect(main.getByRole('link', { name: 'Paramètres' })).toHaveCount(0);
    await expect(main.getByRole('combobox')).toHaveCount(0);
    await expect(main.getByRole('checkbox')).toHaveCount(0);
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('leaves the demo for the sign-up page with « Créer mon compte »', async () => {
    await banner.getByRole('link', { name: 'Créer mon compte' }).click();

    await expect(page).toHaveURL('/inscription');
    await expect(page.getByRole('note', { name: 'Démo' })).toHaveCount(0);
  });
});

test('tells the visitor once the reset of the night closed the demo', async ({ page }) => {
  const dialog = page.getByRole('alertdialog', { name: 'La démo a été remise à zéro' });

  await test.step('opens the dialog when the API refuses the session', async () => {
    await openDemo(page);
    // The reset deletes the demo users: their tokens and their refresh cookies are refused.
    await page.route(SIGNED_IN_REQUESTS, (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/problem+json',
        body: JSON.stringify({ type: 'about:blank', title: 'Unauthorized', status: 401 }),
      }),
    );
    await page.route(`${API_URL}/auth/refresh`, (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/problem+json',
        body: JSON.stringify({ type: 'about:blank', title: 'Unauthorized', status: 401 }),
      }),
    );
    await getNavigation(page)
      .getByRole('link', { name: /^Brouillons/u })
      .click();

    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole('heading', { name: 'La démo a été remise à zéro' }),
    ).toBeFocused();
    await expect(page.getByRole('alertdialog', { name: 'Votre session a expiré' })).toHaveCount(0);
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('reopens the demo on the dashboard', async () => {
    await page.unrouteAll();
    await dialog.getByRole('button', { name: 'Rouvrir la démo' }).click();

    await expect(page).toHaveURL('/');
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('note', { name: 'Démo' })).toBeVisible();
  });
});

test.describe('Phone, 390 × 844', () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test('shows the short banner, and the demo in the menu', async ({ page }) => {
    await openDemo(page);

    const banner = page.getByRole('note', { name: 'Démo' });
    await expect(banner.getByText('Démo partagée, remise à zéro chaque nuit')).toBeVisible();
    await expect(banner.getByRole('link', { name: 'Créer mon compte' })).toBeHidden();

    await page.goto('/menu');
    await expect(page.getByText('Démo partagée', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Créer mon compte' })).toBeVisible();
    await page.getByRole('button', { name: 'Quitter la démo' }).click();
    await expect(page).toHaveURL('/connexion');
  });
});
