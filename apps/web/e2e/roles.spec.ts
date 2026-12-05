import { expect, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import { dispatchDueJobs, findInvitationPath } from './queue';
import { WEB_URL } from './servers';
import { findAxeViolations, signInThroughApi, signUpThroughApi } from './utils';

/** Admin of the roles journey, new in the empty database of the run. */
const ADMIN_ACCOUNT = {
  name: 'Margaux Petit',
  email: 'margaux@tissages-petit.fr',
  password: 'Navette2026',
  workspaceName: 'Tissages Petit',
} as const satisfies E2eAccount;

/** Viewer that the admin invites, then turns into an editor. */
const VIEWER = {
  name: 'Lucas Morel',
  email: 'lucas@tissages-petit.fr',
  password: 'Bobine2026',
} as const;

test('turns a viewer into an editor from the team', async ({ browser, page, request }) => {
  await signUpThroughApi({ request, account: ADMIN_ACCOUNT });
  await signInThroughApi({ page, account: ADMIN_ACCOUNT });
  const viewerContext = await browser.newContext({ baseURL: WEB_URL });
  const viewerPage = await viewerContext.newPage();
  const main = page.getByRole('main');

  await test.step('invites a viewer', async () => {
    await page.goto('/comptes');
    // The header button: the empty state of an admin alone holds another one.
    await main.getByRole('button', { name: 'Inviter un membre' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Inviter un membre' });
    await dialog.getByLabel('Adresse e-mail').fill(VIEWER.email);
    await dialog.getByRole('radio', { name: 'Lecteur' }).check();
    await dialog.getByRole('button', { name: 'Envoyer l’invitation' }).click();

    const sent = page.getByRole('dialog', { name: 'C’est envoyé' });
    await expect(sent.getByText(`Invitation envoyée à ${VIEWER.email}`)).toBeFocused();
    await sent.getByRole('button', { name: 'Terminer' }).click();
  });

  await test.step('lets the viewer create their account from the e-mail', async () => {
    const invitationPath = findInvitationPath({ output: dispatchDueJobs(), email: VIEWER.email });
    await viewerPage.goto(invitationPath);
    await viewerPage.getByLabel('Prénom et nom').fill(VIEWER.name);
    await viewerPage.getByLabel('Mot de passe', { exact: true }).fill(VIEWER.password);
    await viewerPage.getByRole('checkbox', { name: /^J’accepte les conditions/u }).check();
    await viewerPage.getByRole('button', { name: 'Créer mon compte' }).click();

    await expect(viewerPage).toHaveURL('/');
  });

  await test.step('changes the role of the viewer, at once', async () => {
    await page.reload();
    const menu = main.getByRole('combobox', { name: `Rôle de ${VIEWER.name}` });
    await expect(menu).toHaveValue('viewer');
    await expect(main.getByText('Lit les publications, sans en créer')).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);

    await menu.selectOption({ label: 'Rédacteur' });

    await expect(
      page.getByText(`${VIEWER.name} est maintenant rédacteur. Un e-mail l’en informe.`),
    ).toBeVisible();
    await expect(menu).toHaveValue('editor');
    await expect(
      main.getByRole('checkbox', { name: 'Validation requise avant publication' }),
    ).not.toBeChecked();
  });

  await test.step('keeps the new role once the page is read again', async () => {
    await page.reload();

    await expect(main.getByRole('combobox', { name: `Rôle de ${VIEWER.name}` })).toHaveValue(
      'editor',
    );
    await expect(
      main.getByRole('combobox', { name: `Rôle de ${ADMIN_ACCOUNT.name} (vous)` }),
    ).toHaveCount(0);
    await expect(
      main.getByText(
        'Seul administrateur de l’espace. Nommez-en un autre avant de changer votre rôle.',
      ),
    ).toBeVisible();
  });

  await viewerContext.close();
});
