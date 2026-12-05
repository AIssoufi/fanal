import { expect, test } from '@playwright/test';

import { findAxeViolations, getNavigation } from './utils';

/** Sentence of the box of the demo, from the Login mockup. */
const DEMO_DESCRIPTION =
  'Entrez dans l’espace Maison Lumen avec le compte de démonstration. Il est partagé entre les visiteurs et revient à zéro chaque nuit.';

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
