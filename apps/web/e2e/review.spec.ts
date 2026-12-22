import { expect, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import { dispatchDueJobs, findInvitationPath } from './queue';
import { WEB_URL } from './servers';
import {
  connectLinkedInPage,
  findAxeViolations,
  parisDay,
  signInThroughApi,
  signUpThroughApi,
  writePost,
} from './utils';

/** Admin of the review journey, new in the empty database of the run. */
const ADMIN_ACCOUNT = {
  name: 'Sophie Laurent',
  email: 'sophie@ceramiques-laurent.fr',
  password: 'Faience2026',
  workspaceName: 'Céramiques Laurent',
} as const satisfies E2eAccount;

/** Editor that the admin invites, whose posts go through a review. */
const EDITOR = {
  name: 'Théo Bernard',
  firstName: 'Théo',
  email: 'theo@ceramiques-laurent.fr',
  password: 'Emaillage2026',
} as const;

/** Text of the post that the editor submits, short enough to be its name. */
const POST_TEXT = 'Cuisson raku samedi.';

/** Time of the submitted post, tomorrow. */
const POST_TIME = '10:15';

test('invites an editor whose posts go through a review, who submits a post that the admin approves, then cancels that decision, and takes the approved post back to the drafts', async ({
  browser,
  page,
  request,
}) => {
  await signUpThroughApi({ request, account: ADMIN_ACCOUNT });
  await signInThroughApi({ page, account: ADMIN_ACCOUNT });
  const editorContext = await browser.newContext({ baseURL: WEB_URL });
  const editorPage = await editorContext.newPage();
  const main = page.getByRole('main');

  await test.step('connects a LinkedIn page', async () => {
    await connectLinkedInPage(page);
  });

  await test.step('invites an editor whose posts need a review', async () => {
    // The header button: the empty state of an admin alone holds another one.
    await main.getByRole('button', { name: 'Inviter un membre' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Inviter un membre' });
    await dialog.getByLabel('Adresse e-mail').fill(EDITOR.email);
    await expect(dialog.getByRole('radio', { name: 'Rédacteur' })).toBeChecked();
    await dialog
      .getByRole('checkbox', { name: 'Faire valider ses publications avant envoi' })
      .check();
    await dialog.getByRole('button', { name: 'Envoyer l’invitation' }).click();

    const sent = page.getByRole('dialog', { name: 'C’est envoyé' });
    await expect(sent.getByText(`Invitation envoyée à ${EDITOR.email}`)).toBeFocused();
    await sent.getByRole('button', { name: 'Terminer' }).click();
  });

  await test.step('lets the editor create their account from the e-mail', async () => {
    const invitationPath = findInvitationPath({ output: dispatchDueJobs(), email: EDITOR.email });
    await editorPage.goto(invitationPath);

    await expect(
      editorPage.getByRole('heading', {
        level: 1,
        name: `Rejoindre ${ADMIN_ACCOUNT.workspaceName}`,
      }),
    ).toBeVisible();
    await expect(editorPage).toHaveTitle('Fanal, invitation');
    await expect(editorPage.getByText(`Invitation de ${ADMIN_ACCOUNT.name}`)).toBeVisible();
    await expect(
      editorPage.getByText(
        'Vous écrivez et programmez des publications. Un administrateur les relit avant leur envoi.',
      ),
    ).toBeVisible();
    await expect(editorPage.getByLabel('Adresse e-mail')).toHaveValue(EDITOR.email);
    await expect(editorPage.getByText(/^Ce lien reste valable jusqu’au /u)).toBeVisible();
    expect(await findAxeViolations(editorPage)).toEqual([]);
    await editorPage.getByLabel('Prénom et nom').fill(EDITOR.name);
    await editorPage.getByLabel('Mot de passe', { exact: true }).fill(EDITOR.password);
    await editorPage.getByRole('checkbox', { name: /^J’accepte les conditions/u }).check();
    await editorPage.getByRole('button', { name: 'Créer mon compte' }).click();

    await expect(editorPage).toHaveURL('/');
    await expect(editorPage).toHaveTitle('Fanal, tableau de bord');
    await expect(
      editorPage.getByText(`Bienvenue dans ${ADMIN_ACCOUNT.workspaceName}`),
    ).toBeVisible();
    await expect(
      editorPage.getByText('Vous avez rejoint l’espace avec le rôle rédacteur.'),
    ).toBeVisible();
  });

  await test.step('lets the editor submit a post for tomorrow', async () => {
    await editorPage.goto('/publier');
    await writePost({ page: editorPage, text: POST_TEXT });
    await editorPage.getByLabel('Date').fill(parisDay(1));
    await editorPage.getByLabel('Heure').fill(POST_TIME);
    const editorHeader = editorPage.getByRole('main').locator('header').first();
    await expect(editorHeader.getByRole('button', { name: 'Programmer' })).toHaveCount(0);

    await editorHeader.getByRole('button', { name: 'Soumettre pour validation' }).click();

    const dialog = editorPage.getByRole('dialog', { name: 'Publication soumise' });
    await expect(dialog.getByText(POST_TEXT)).toBeVisible();
    expect(await findAxeViolations(editorPage)).toEqual([]);
  });

  await test.step('lists the post among those to review', async () => {
    await page.goto('/validation');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Publications à valider' }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Fanal, publications à valider');
    const card = main.getByRole('article', { name: POST_TEXT });
    await expect(
      card.getByText(new RegExp(`^${EDITOR.name} · prévue le .+ sur LinkedIn$`, 'u')),
    ).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
    await card.getByRole('link', { name: 'Relire' }).click();
  });

  await test.step('approves it, and the editor is told', async () => {
    await expect(page).toHaveTitle('Fanal, relire une publication');
    await expect(main.getByText(new RegExp(`^Soumise par ${EDITOR.name} `, 'u'))).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);

    await main.getByRole('button', { name: 'Valider et programmer' }).click();

    await expect(
      main.getByRole('heading', { level: 2, name: 'Publication validée' }),
    ).toBeFocused();
    await expect(
      main.getByText(new RegExp(`à 10 h 15\\. Un e-mail prévient ${EDITOR.firstName}\\.$`, 'u')),
    ).toBeVisible();
    await expect(main.getByText(`${ADMIN_ACCOUNT.name} a validé · à l’instant`)).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
    expect(dispatchDueJobs()).toContain(
      `E-mail to ${EDITOR.email}\nSubject: Votre publication est validée`,
    );
  });

  await test.step('cancels the decision, which puts the post back among those to review', async () => {
    await main.getByRole('button', { name: 'Annuler ma décision' }).click();

    await expect(
      page.getByText('Décision annulée : la publication est de nouveau à valider.'),
    ).toBeVisible();
    await expect(main.getByRole('heading', { level: 2, name: 'Votre décision' })).toBeFocused();
    await expect(main.getByText(`${ADMIN_ACCOUNT.name} a validé · à l’instant`)).toHaveCount(0);
    expect(await findAxeViolations(page)).toEqual([]);

    await page.goto('/validation');
    await expect(main.getByRole('article', { name: POST_TEXT })).toBeVisible();
  });

  await test.step('lets the editor take the post, approved again, back to the drafts', async () => {
    await main
      .getByRole('article', { name: POST_TEXT })
      .getByRole('link', { name: 'Relire' })
      .click();
    await main.getByRole('button', { name: 'Valider et programmer' }).click();
    await expect(
      main.getByRole('heading', { level: 2, name: 'Publication validée' }),
    ).toBeFocused();

    await editorPage.goto(`/calendrier?vue=semaine&jour=${parisDay(1)}`);
    const detail = editorPage.getByRole('complementary', { name: POST_TEXT });
    const unschedule = detail.getByRole('button', { name: 'Annuler la programmation' });
    await expect(
      detail.getByText(/^Une publication déjà validée ne se déplace pas/u),
    ).toBeVisible();
    await expect(detail.getByRole('link', { name: 'Modifier' })).toHaveCount(0);
    await unschedule.focus();
    await editorPage.keyboard.press('Enter');

    const dialog = editorPage.getByRole('alertdialog', { name: /^Annuler la programmation\s\?$/u });
    const keep = dialog.getByRole('button', { name: 'Garder la programmation' });
    await expect(keep).toBeFocused();
    expect(await findAxeViolations(editorPage)).toEqual([]);
    await editorPage.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(unschedule).toBeFocused();

    await editorPage.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Annuler la programmation' }).click();

    await expect(editorPage.getByText(/^Programmation annulée\./u)).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(detail.getByText('Brouillon')).toBeVisible();
    await expect(detail.getByRole('button', { name: 'Déplacer' })).toBeFocused();
    await expect(detail.getByRole('link', { name: 'Modifier' })).toBeVisible();
    expect(await findAxeViolations(editorPage)).toEqual([]);
  });

  await editorContext.close();
});
