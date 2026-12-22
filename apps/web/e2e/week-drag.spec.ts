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
const WEEK_DRAG_ACCOUNT = {
  name: 'Alice Fontaine',
  email: 'alice@verrerie-fontaine.fr',
  password: 'Semaine2026',
  workspaceName: 'Verrerie Fontaine',
} as const satisfies E2eAccount;

/** Text of the post that the journey drags, short enough to be its name in the calendar. */
const POST_TEXT = 'Soufflage en direct.';

/** Days of a week. */
const WEEK_DAYS = 7;

/** Window tall enough for the whole week, so that the page never scrolls under the mouse. */
const VIEWPORT = { width: 1440, height: 1200 };

/** Steps of a movement of the mouse, as a hand makes them. */
const MOUSE_STEPS = 8;

/** Where the mouse takes the card, in pixels from its top left corner. */
const GRIP = { x: 30, y: 30 } as const;

/** Where the mouse takes the card to hold it low in the window, out of the part that scrolls it. */
const TOP_GRIP = { x: 30, y: 6 } as const;

/** Window of the boards, shorter than the week. */
const SHORT_VIEWPORT = { width: 1440, height: 900 } as const;

/** Heights of the mouse in that window: the reason of a refusal fits below the card, or not. */
const MOUSE_HEIGHTS = { middle: 500, low: 840 } as const;

/** Space between the card and the reason of a refusal, and between it and the window, in pixels. */
const REASON = { gap: 4, margin: 8 } as const;

/** Half a step of the week, in pixels: a post held closer to its place has not left it. */
const HALF_STEP = 7;

/** Height of an hour of the grid, in pixels, and the first hour that it shows. */
const GRID = { hourHeight: 56, firstHour: 8 } as const;

/** Days from today to the Monday of the next week, in Paris: none of its slots is past. */
const NEXT_MONDAY_DAYS =
  WEEK_DAYS - ((new Date(`${parisDay(0)}T12:00:00Z`).getUTCDay() + WEEK_DAYS - 1) % WEEK_DAYS);

/** Days of the journey: that of the post, where it goes, the same a week later, and a past one. */
const DAYS = {
  start: parisDay(NEXT_MONDAY_DAYS + 1),
  target: parisDay(NEXT_MONDAY_DAYS + 3),
  nextWeek: parisDay(NEXT_MONDAY_DAYS + 3 + WEEK_DAYS),
  past: parisDay(NEXT_MONDAY_DAYS + 3 - 2 * WEEK_DAYS),
} as const;

/**
 * Finds the hours of a day of the week.
 *
 * @param page Page of the browser.
 * @param day The day, `YYYY-MM-DD`.
 * @returns Its column, from 08:00.
 */
function getHours(page: Page, day: string): Locator {
  return page.locator(`[data-drop-day="${day}"][data-drop-row="hours"]`);
}

/**
 * Finds the post in a day.
 *
 * @param page Page of the browser.
 * @param day The day, `YYYY-MM-DD`.
 * @returns Its link.
 */
function getPost(page: Page, day: string): Locator {
  return getHours(page, day).locator('[data-post-id]');
}

/**
 * Finds where an element is.
 *
 * @param target The element.
 * @returns Its box in the window.
 */
async function getBox(target: Locator) {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error('Nothing to aim at.');
  }
  return box;
}

/** Parameters of {@link pressPost}. */
interface PressPostParams {
  /** Page of the browser. */
  page: Page;
  /** Day of the post, `YYYY-MM-DD`. */
  day: string;
  /** Where the mouse takes the card, from its top left corner. */
  grip?: { x: number; y: number };
}

/**
 * Presses the mouse on the post, once its last landing is over: until then its box still moves.
 *
 * @param params The post and where the mouse takes it.
 * @returns The place of the card in the window.
 */
async function pressPost({ page, day, grip = GRIP }: PressPostParams) {
  const post = getPost(page, day);
  await expect(post).toHaveCSS('animation-name', 'none');
  const box = await getBox(post);
  await page.mouse.move(box.x + grip.x, box.y + grip.y);
  await page.mouse.down();
  return box;
}

/** Parameters of {@link aimAt}. */
interface AimAtParams {
  /** Page of the browser. */
  page: Page;
  /** The day, `YYYY-MM-DD`. */
  day: string;
  /** The hour that the top of the card reaches: 14.75 for 14:45. */
  hour: number;
}

/** Moves the post held so that the top of its card reaches a slot. */
async function aimAt({ page, day, hour }: AimAtParams) {
  const { x, y } = await getBox(getHours(page, day));
  const top = y + (hour - GRID.firstHour) * GRID.hourHeight;
  await page.mouse.move(x + GRIP.x, top + GRIP.y, { steps: MOUSE_STEPS });
}

/** Parameters of {@link nudgePost}. */
interface NudgePostParams {
  /** Page of the browser. */
  page: Page;
  /** Day of the post, `YYYY-MM-DD`. */
  day: string;
  /** Where its card is dropped, in pixels under its place; negative above it. */
  distance: number;
}

/** Drags the post an hour down its own day, then drops it close to its place. */
async function nudgePost({ page, day, distance }: NudgePostParams) {
  const { x, y } = await pressPost({ page, day });
  await page.mouse.move(x + GRIP.x, y + GRIP.y + GRID.hourHeight, { steps: MOUSE_STEPS });
  await page.mouse.move(x + GRIP.x, y + GRIP.y + distance, { steps: MOUSE_STEPS });
  await page.mouse.up();
}

test('drags a post to other days and times of the week', async ({ page, request }) => {
  await page.setViewportSize(VIEWPORT);
  await signUpThroughApi({ request, account: WEEK_DRAG_ACCOUNT });
  await signInThroughApi({ page, account: WEEK_DRAG_ACCOUNT });

  await test.step('schedules a post', async () => {
    await connectLinkedInPage(page);
    await page.goto('/publier');
    await writePost({ page, text: POST_TEXT });
    await page.getByLabel('Date').fill(DAYS.start);
    await page.getByLabel('Heure').fill('12:20');
    await page.locator('main header').first().getByRole('button', { name: 'Programmer' }).click();
    await expect(page.getByRole('dialog', { name: 'Publication programmée' })).toBeVisible();
    await page.goto(`/calendrier?vue=semaine&jour=${DAYS.start}`);
    await expect(getPost(page, DAYS.start)).toBeVisible();
  });

  await test.step('keeps a post put back less than half a step from its place', async () => {
    for (const distance of [1 - HALF_STEP, HALF_STEP - 1]) {
      await nudgePost({ page, day: DAYS.start, distance });

      await expect(page.getByText('Déplacement abandonné.')).toBeAttached();
      await expect(getPost(page, DAYS.start)).toContainText('12:20');
    }
  });

  await test.step('moves it to the nearest step from half a step on', async () => {
    for (const { distance, time } of [
      { distance: -HALF_STEP, time: '12:15' },
      { distance: HALF_STEP, time: '12:30' },
    ]) {
      await nudgePost({ page, day: DAYS.start, distance });

      await expect(getPost(page, DAYS.start)).toContainText(time);
      await page.getByRole('status').getByRole('button', { name: 'Annuler' }).click();
      await expect(getPost(page, DAYS.start)).toContainText('12:20');
    }
  });

  await test.step('gives up with Escape', async () => {
    await pressPost({ page, day: DAYS.start });
    await aimAt({ page, day: DAYS.target, hour: 14.75 });
    // The card held and the chip of the hours column.
    await expect(page.getByText('14:45')).toHaveCount(2);
    expect(await findAxeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.mouse.up();

    await expect(page.getByText('14:45')).toHaveCount(0);
    await expect(getPost(page, DAYS.start)).toBeFocused();
  });

  await test.step('drops it on another day and time, then undoes it', async () => {
    await pressPost({ page, day: DAYS.start });
    await aimAt({ page, day: DAYS.target, hour: 14.75 });
    await page.mouse.up();

    await expect(page.getByText(/^Publication déplacée au .* à 14\sh\s45\.$/u)).toBeVisible();
    await expect(getPost(page, DAYS.target)).toContainText('14:45');
    await expect(getPost(page, DAYS.target)).toBeFocused();
    await page.getByRole('status').getByRole('button', { name: 'Annuler' }).click();

    await expect(page.getByText(/^Déplacement annulé/u)).toBeVisible();
    await expect(getPost(page, DAYS.start)).toContainText('12:20');
  });

  await test.step('keeps the move after a reload, without any animation when asked', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await pressPost({ page, day: DAYS.start });
    await aimAt({ page, day: DAYS.target, hour: 9.25 });
    await page.mouse.up();

    await expect(page.getByText(/^Publication déplacée au/u)).toBeVisible();
    await expect(getPost(page, DAYS.target)).toHaveCSS('animation-name', 'none');
    await page.reload();
    await expect(getPost(page, DAYS.target)).toContainText('09:15');
  });

  await test.step('turns the week over an arrow, and drops the post there', async () => {
    await pressPost({ page, day: DAYS.target });
    const arrow = await getBox(page.getByRole('button', { name: 'Semaine suivante' }));
    await page.mouse.move(arrow.x + arrow.width / 2, arrow.y + arrow.height / 2, {
      steps: MOUSE_STEPS,
    });
    await expect(getHours(page, DAYS.nextWeek)).toBeVisible();
    await aimAt({ page, day: DAYS.nextWeek, hour: 16 });
    await page.mouse.up();

    await expect(page.getByText(/^Publication déplacée au .* à 16\sh\s00\.$/u)).toBeVisible();
    await expect(getPost(page, DAYS.nextWeek)).toBeFocused();
  });

  await test.step('keeps the reason of a past slot in the window', async () => {
    await page.setViewportSize(SHORT_VIEWPORT);
    await pressPost({ page, day: DAYS.nextWeek, grip: TOP_GRIP });
    const arrow = await getBox(page.getByRole('button', { name: 'Semaine précédente' }));
    await page.mouse.move(arrow.x + arrow.width / 2, arrow.y + arrow.height / 2, {
      steps: MOUSE_STEPS,
    });
    await expect(getHours(page, DAYS.past)).toBeVisible();

    const { x } = await getBox(page.locator('[data-drop-row="hours"]').first());
    const reason = page.getByText('Heure passée', { exact: true });
    const card = reason.locator('..');
    await page.mouse.move(x + TOP_GRIP.x, MOUSE_HEIGHTS.middle, { steps: MOUSE_STEPS });
    const cardInMiddle = await getBox(card);
    const reasonBelow = await getBox(reason);
    expect(reasonBelow.y).toBeCloseTo(cardInMiddle.y + cardInMiddle.height + REASON.gap, 0);
    expect(reasonBelow.x).toBeCloseTo(cardInMiddle.x, 0);

    await page.mouse.move(x + TOP_GRIP.x, MOUSE_HEIGHTS.low, { steps: MOUSE_STEPS });
    const cardLow = await getBox(card);
    const reasonAbove = await getBox(reason);
    const endBelow = cardLow.y + cardLow.height + REASON.gap + reasonAbove.height;
    expect(endBelow).toBeGreaterThan(SHORT_VIEWPORT.height - REASON.margin);
    expect(reasonAbove.y + reasonAbove.height).toBeCloseTo(cardLow.y - REASON.gap, 0);

    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(getPost(page, DAYS.nextWeek)).toBeFocused();
  });
});
