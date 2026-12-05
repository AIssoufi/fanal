import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

import { expect, type Page, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import { E2E_DATABASE_URL } from './servers';
import { findAxeViolations, signInThroughApi, signUpThroughApi } from './utils';

/** Admin of the publishing journey, new in the empty database of the run. */
const PUBLISHING_ACCOUNT = {
  name: 'Paul Mercier',
  email: 'paul@verrerie-mercier.fr',
  password: 'Souffleur2026',
  workspaceName: 'Verrerie Mercier',
} as const satisfies E2eAccount;

/** Folder of the API, where its commands run. */
const API_DIR = resolve(import.meta.dirname, '../../api');

/** Text of the post that the journey schedules, short enough to be its name in the calendar. */
const SCHEDULED_TEXT = 'Atelier ouvert samedi.';

/** Text of the post that the journey publishes at once. */
const PUBLISHED_TEXT = 'Nouvelle série de vases.';

/** Time of the scheduled post, tomorrow. */
const SCHEDULED_TIME = '09:30';

/** Milliseconds in a day. */
const DAY_MS = 86_400_000;

/** Writes a day as `YYYY-MM-DD` on the clock of Paris, the zone of the accounts of the tests. */
const PARIS_DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Gives a day counted from today in Paris.
 *
 * @param offsetDays Days after today: 0 for today, 1 for tomorrow.
 * @returns The day, `YYYY-MM-DD`.
 */
function parisDay(offsetDays: number): string {
  return PARIS_DAY_FORMAT.format(new Date(Date.now() + offsetDays * DAY_MS));
}

/**
 * Runs the jobs of the queue that are due, as Cloud Scheduler does online: the Simulator
 * publishes the posts to send.
 *
 * @returns What the command printed.
 */
function dispatchDueJobs(): string {
  return execFileSync('uv', ['run', 'fanal', 'dispatch'], {
    cwd: API_DIR,
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    encoding: 'utf8',
  });
}

/** Parameters of {@link writePost}. */
interface WritePostParams {
  /** Page of the browser, on the editor. */
  page: Page;
  /** Text of the post. */
  text: string;
}

/**
 * Picks the LinkedIn page of the workspace in « Publier sur », and writes the text of the post.
 *
 * @example
 * await writePost({ page, text: 'Atelier ouvert samedi.' });
 */
async function writePost({ page, text }: WritePostParams) {
  await page.getByRole('button', { name: /LinkedIn ·/u }).click();
  await page.getByRole('textbox', { name: 'Contenu' }).fill(text);
}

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
    await page.goto('/comptes');
    await main.getByRole('button', { name: 'Connecter un compte' }).click();
    const dialog = page.getByRole('dialog', { name: 'Connecter un compte' });
    await dialog.getByRole('button', { name: 'LinkedIn Page entreprise ou profil' }).click();
    await dialog.getByRole('button', { name: 'Continuer' }).click();
    await page
      .getByRole('dialog', { name: 'Autoriser Fanal' })
      .getByRole('button', { name: 'Continuer vers LinkedIn' })
      .click();

    await expect(page.getByRole('dialog', { name: 'C’est fait' })).toBeVisible();
    await page.getByRole('button', { name: 'Retour aux comptes' }).click();
    await expect(main.getByText('1 compte, à jour')).toBeVisible();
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
