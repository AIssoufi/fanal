import { expect, type Locator, type Page, test } from '@playwright/test';

import type { E2eAccount } from './constants';
import {
  connectLinkedInPage,
  findAxeViolations,
  parisDay,
  signInThroughApi,
  signUpThroughApi,
  writePost,
} from './utils';

/** Admin of the journey, new in the empty database of the run. */
const DRAG_ACCOUNT = {
  name: 'Paul Renard',
  email: 'paul@atelier-renard.fr',
  password: 'Glisser2026',
  workspaceName: 'Atelier Renard',
} as const satisfies E2eAccount;

/** Text of the post that the journey drags, short enough to be its name in the calendar. */
const POST_TEXT = 'Portrait de verrier.';

/** Days from today that surely reach another month. */
const NEXT_MONTH_DAYS = 32;

/** Days of the month of the journey: that of the post, where it goes, and a day further. */
const DAYS = { start: '10', target: '18', other: '20' } as const;

/** Window tall enough for the whole month, so that the page never scrolls under the mouse. */
const VIEWPORT = { width: 1440, height: 1200 };

/** Steps of a movement of the mouse, as a hand makes them. */
const MOUSE_STEPS = 8;

/** Month of the journey, `YYYY-MM`: the next one, so that none of its days is past. */
const MONTH = parisDay(NEXT_MONTH_DAYS).slice(0, 7);

/**
 * Finds a day of the month of the journey.
 *
 * @param page Page of the browser.
 * @param day The day, two digits.
 * @returns Its cell.
 */
function getDay(page: Page, day: string): Locator {
  return page.locator(`[data-drop-day="${MONTH}-${day}"]`);
}

/**
 * Finds the post in a day.
 *
 * @param day Cell of the day.
 * @returns Its link.
 */
function getPost(day: Locator): Locator {
  return day.getByRole('link', { name: new RegExp(POST_TEXT, 'u') });
}

/**
 * Presses the mouse on the post, once its last landing is over: until then its box still moves.
 *
 * @param page Page of the browser.
 * @param day Cell of its day.
 */
async function pressPost(page: Page, day: Locator) {
  const post = getPost(day);
  await expect(post).toHaveCSS('animation-name', 'none');
  await moveTo(page, post);
  await page.mouse.down();
}

/**
 * Moves the mouse to the middle of an element, as a hand does.
 *
 * @param page Page of the browser.
 * @param target The element.
 */
async function moveTo(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error('Nothing to aim at.');
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: MOUSE_STEPS });
}

test('drags a post to other days of the month', async ({ page, request }) => {
  await page.setViewportSize(VIEWPORT);
  await signUpThroughApi({ request, account: DRAG_ACCOUNT });
  await signInThroughApi({ page, account: DRAG_ACCOUNT });
  const start = getDay(page, DAYS.start);
  const target = getDay(page, DAYS.target);

  await test.step('schedules a post', async () => {
    await connectLinkedInPage(page);
    await page.goto('/publier');
    await writePost({ page, text: POST_TEXT });
    await page.getByLabel('Date').fill(`${MONTH}-${DAYS.start}`);
    await page.getByLabel('Heure').fill('12:00');
    await page.locator('main header').first().getByRole('button', { name: 'Programmer' }).click();
    await expect(page.getByRole('dialog', { name: 'Publication programmée' })).toBeVisible();
    await page.goto(`/calendrier?jour=${MONTH}-${DAYS.start}`);
    await expect(getPost(start)).toBeVisible();
  });

  await test.step('gives up with Escape', async () => {
    await pressPost(page, start);
    await moveTo(page, target);
    await expect(target.getByText('12:00')).toBeVisible();
    expect(await findAxeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.mouse.up();

    await expect(target.getByText('12:00')).toBeHidden();
    await expect(getPost(start)).toBeFocused();
  });

  await test.step('drops it on another day, at the same time, then undoes it', async () => {
    await pressPost(page, start);
    await moveTo(page, target);
    await page.mouse.up();

    await expect(getPost(target)).toBeFocused();
    await expect(page.getByText(/^Publication déplacée au .* à 12\sh\s00\.$/u)).toBeVisible();
    await expect(page).toHaveURL(/\/calendrier\?jour=/u);
    expect(await findAxeViolations(page)).toEqual([]);
    await page.getByRole('status').getByRole('button', { name: 'Annuler' }).click();

    await expect(page.getByText(/^Déplacement annulé/u)).toBeVisible();
    await expect(getPost(start)).toBeVisible();
  });

  await test.step('keeps the move after a reload, without any animation when asked', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await pressPost(page, start);
    await moveTo(page, target);
    await page.mouse.up();

    await expect(page.getByText(/^Publication déplacée au/u)).toBeVisible();
    await expect(getPost(target)).toHaveCSS('animation-name', 'none');
    await page.reload();
    await expect(getPost(target)).toContainText('12:00');
  });

  await test.step('turns the month over an arrow, and drops the post there', async () => {
    await pressPost(page, target);
    await moveTo(page, page.getByRole('button', { name: 'Mois suivant' }));
    await expect(target).toHaveCount(0);
    const other = page.locator(`[data-drop-day$="-${DAYS.other}"]`);
    await moveTo(page, other);
    await page.mouse.up();

    await expect(page.getByText(/^Publication déplacée au .* 20\s/u)).toBeVisible();
    await expect(getPost(other)).toBeFocused();
  });

  await test.step('refuses a past day, reached over the other arrow', async () => {
    const shown = page.locator(`[data-drop-day$="-${DAYS.other}"]`);
    const pastDay = page.locator(
      `[data-drop-day="${parisDay(-NEXT_MONTH_DAYS).slice(0, 7)}-${DAYS.other}"]`,
    );
    await pressPost(page, shown);
    await moveTo(page, page.getByRole('button', { name: 'Mois précédent' }));
    await expect(pastDay).toBeVisible();
    await moveTo(page, pastDay);
    await expect(pastDay.getByText('Jour passé')).toBeVisible();
    await page.mouse.up();

    await expect(
      page.getByText('Ce jour est passé. Choisissez aujourd’hui ou un jour à venir.'),
    ).toBeVisible();
    // Nothing moved: the month of the post shows again, the focus on the post.
    await expect(pastDay).toHaveCount(0);
    await expect(getPost(shown)).toBeFocused();
  });
});
