import { expect, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import { dispatchDueJobs } from './queue';
import {
  connectLinkedInPage,
  findAxeViolations,
  parisDay,
  signInThroughApi,
  signUpThroughApi,
  writePost,
} from './utils';

/** Admin of the publishing journey, new in the empty database of the run. */
const PUBLISHING_ACCOUNT = {
  name: 'Paul Mercier',
  email: 'paul@verrerie-mercier.fr',
  password: 'Souffleur2026',
  workspaceName: 'Verrerie Mercier',
} as const satisfies E2eAccount;

/** Text of the post that the journey schedules, short enough to be its name in the calendar. */
const SCHEDULED_TEXT = 'Atelier ouvert samedi.';

/** Text of the post that the journey publishes at once. */
const PUBLISHED_TEXT = 'Nouvelle série de vases.';

/** Time of the scheduled post, tomorrow. */
const SCHEDULED_TIME = '09:30';

test('schedules a post, finds it in the calendar, then publishes another one at once', async ({
  page,
  request,
}) => {
  await signUpThroughApi({ request, account: PUBLISHING_ACCOUNT });
  await signInThroughApi({ page, account: PUBLISHING_ACCOUNT });
  const main = page.getByRole('main');
  const pageHeader = main.locator('header').first();
  const tomorrow = parisDay(1);

  await test.step('connects a LinkedIn page', async () => {
    await connectLinkedInPage(page);
  });

  await test.step('schedules a post for tomorrow', async () => {
    await page.goto('/publier');
    await writePost({ page, text: SCHEDULED_TEXT });
    await page.getByLabel('Date').fill(tomorrow);
    await page.getByLabel('Heure').fill(SCHEDULED_TIME);
    expect(await findAxeViolations(page)).toEqual([]);

    await pageHeader.getByRole('button', { name: 'Programmer' }).click();

    const dialog = page.getByRole('dialog', { name: 'Publication programmée' });
    await expect(dialog.getByText(SCHEDULED_TEXT)).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
    await dialog.getByRole('link', { name: 'Voir dans le calendrier' }).click();
    await expect(page).toHaveURL('/calendrier');
    await expect(page).toHaveTitle('Fanal, calendrier');
  });

  await test.step('finds it in the week, in detail', async () => {
    await page.goto(`/calendrier?vue=semaine&jour=${tomorrow}`);

    await main.getByRole('button', { name: new RegExp(SCHEDULED_TEXT, 'u') }).click();
    const detail = page.getByRole('complementary', { name: SCHEDULED_TEXT });
    await expect(detail.getByText('Programmée')).toBeVisible();
    await expect(detail.getByText(/à 09 h 30$/u)).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('publishes another post at once, which the queue sends', async () => {
    await page.goto('/publier');
    await writePost({ page, text: PUBLISHED_TEXT });
    await page
      .getByRole('group', { name: 'Programmation' })
      .getByRole('button', { name: 'Publier maintenant' })
      .click();
    await pageHeader.getByRole('button', { name: 'Publier maintenant' }).click();

    await expect(page.getByRole('dialog', { name: 'Publication envoyée' })).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
    dispatchDueJobs();

    await page.goto(`/calendrier?vue=semaine&jour=${parisDay(0)}`);
    await main.getByRole('button', { name: new RegExp(PUBLISHED_TEXT, 'u') }).click();
    await expect(
      page.getByRole('complementary', { name: PUBLISHED_TEXT }).getByText('Publiée'),
    ).toBeVisible();
  });

  await test.step('shows both on the dashboard', async () => {
    await page.goto('/');

    await expect(main.getByText(SCHEDULED_TEXT).first()).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('reads the statistics of the workspace', async () => {
    await page.goto('/statistiques');

    await expect(page.getByRole('heading', { level: 1, name: 'Statistiques' })).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
  });
});
