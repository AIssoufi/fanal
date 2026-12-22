import { type CDPSession, expect, type Locator, type Page, test } from '@playwright/test';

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
const TOUCH_ACCOUNT = {
  name: 'Nadia Perrin',
  email: 'nadia@atelier-perrin.fr',
  password: 'Doigt2026!',
  workspaceName: 'Atelier Perrin',
} as const satisfies E2eAccount;

/** Text of the post that the journey drags, short enough to be its name in the calendar. */
const POST_TEXT = 'Portrait au doigt.';

/** Days from today that surely reach another month. */
const NEXT_MONTH_DAYS = 32;

/** Month of the journey, `YYYY-MM`: the next one, so that none of its days is past. */
const MONTH = parisDay(NEXT_MONTH_DAYS).slice(0, 7);

/** Days of the post: at first, then once dropped on the month of a tablet. */
const DAYS = { start: `${MONTH}-10`, target: `${MONTH}-18` } as const;

/** Window of the tablet mockups. */
const TABLET_VIEWPORT = { width: 834, height: 1194 };

/** Window of the phone mockups. */
const PHONE_VIEWPORT = { width: 390, height: 844 };

/** Window of a phone where the page of a day is taller than the screen. */
const SHORT_PHONE_VIEWPORT = { width: 390, height: 340 };

/** Hold that surely lifts a post, longer than the 400 ms of the app, in milliseconds. */
const HOLD_MS = 600;

/** Steps of a movement of the finger, as a hand makes them. */
const FINGER_STEPS = 8;

/** Height of a swipe that scrolls the page, in pixels. */
const SWIPE_PX = 120;

/** Reads the text selected in the page. */
const SELECTION_SCRIPT = 'String(getSelection())';

/** Reads how far the page is scrolled, in pixels. */
const SCROLL_SCRIPT = 'scrollY';

/**
 * Rule that the days of a tablet and of a phone broke before the drag, since their name leaves out
 * the posts and the short weekday that they show: issue 238.
 */
const KNOWN_VIOLATION = 'label-content-name-mismatch';

/** A point of the window. */
interface Point {
  /** From the left, in pixels. */
  x: number;
  /** From the top, in pixels. */
  y: number;
}

test.use({ hasTouch: true });

/**
 * Finds the middle of an element.
 *
 * @param target The element.
 * @returns The point.
 */
async function getMiddle(target: Locator): Promise<Point> {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error('Nothing to aim at.');
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A finger of the browser itself, so that it scrolls the page as a real one. */
class Finger {
  /** Session of the browser that sends the touches. */
  private readonly session: CDPSession;

  /** Where it is. */
  private point: Point = { x: 0, y: 0 };

  /** @param session Session of the browser that sends the touches. */
  constructor(session: CDPSession) {
    this.session = session;
  }

  /** Puts the finger on a point. */
  async press(point: Point) {
    this.point = point;
    await this.session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [point],
    });
  }

  /** Slides the finger to a point. */
  async slideTo(point: Point) {
    const { x, y } = this.point;
    for (let step = 1; step <= FINGER_STEPS; step += 1) {
      const progress = step / FINGER_STEPS;
      const next = { x: x + (point.x - x) * progress, y: y + (point.y - y) * progress };
      await this.session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [next],
      });
    }
    this.point = point;
  }

  /** Takes the finger off the screen. */
  async release() {
    await this.session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
}

/**
 * Runs axe on the page, without {@link KNOWN_VIOLATION}.
 *
 * @param page Page of the browser.
 * @returns One line per violation.
 */
async function findNewViolations(page: Page): Promise<string[]> {
  const violations = await findAxeViolations(page);
  return violations.filter((violation) => !violation.startsWith(KNOWN_VIOLATION));
}

/**
 * Finds the link of the post; the lines of the month of a tablet have none.
 *
 * @param page Page of the browser.
 * @returns The link.
 */
function getPost(page: Page): Locator {
  return page.locator('[data-post-id]');
}

/** Parameters of {@link holdPost}. */
interface HoldPostParams {
  /** Page of the browser. */
  page: Page;
  /** The finger. */
  finger: Finger;
}

/** Holds the post until it lifts, on a page just opened: after a drop, its box still moves. */
async function holdPost({ page, finger }: HoldPostParams) {
  await finger.press(await getMiddle(getPost(page)));
  await page.waitForTimeout(HOLD_MS);
}

test('drags a post with a finger on a tablet and a phone', async ({ page, request }) => {
  await page.setViewportSize(TABLET_VIEWPORT);
  await signUpThroughApi({ request, account: TOUCH_ACCOUNT });
  await signInThroughApi({ page, account: TOUCH_ACCOUNT });
  const finger = new Finger(await page.context().newCDPSession(page));
  const target = page.locator(`[data-drop-day="${DAYS.target}"]`);

  await test.step('schedules a post', async () => {
    await connectLinkedInPage(page);
    await page.goto('/publier');
    await writePost({ page, text: POST_TEXT });
    await page.getByLabel('Date').fill(DAYS.start);
    await page.getByLabel('Heure').fill('12:00');
    await page.locator('main header').first().getByRole('button', { name: 'Programmer' }).click();
    await expect(page.getByRole('dialog', { name: 'Publication programmée' })).toBeVisible();
  });

  await test.step('tablet: drops it on a day of the month, and keeps the day chosen', async () => {
    await page.goto(`/calendrier?jour=${DAYS.start}`);
    await expect(getPost(page)).toBeVisible();
    await holdPost({ page, finger });
    await finger.slideTo(await getMiddle(target));
    await expect(target.getByText('12:00')).toBeVisible();
    expect(await page.evaluate<string>(SELECTION_SCRIPT)).toBe('');
    expect(await findNewViolations(page)).toEqual([]);
    await finger.release();

    await expect(
      page.getByText(/^Publication déplacée au .* 18\s.* à 12\sh\s00\.$/u),
    ).toBeVisible();
    await expect(target).toContainText('12:00');
    await expect(getPost(page)).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`/calendrier\\?jour=${DAYS.start}$`, 'u'));
  });

  await test.step('phone: a fast swipe on the post scrolls the page', async () => {
    await page.setViewportSize(SHORT_PHONE_VIEWPORT);
    await page.goto(`/calendrier?jour=${DAYS.target}`);
    await expect(getPost(page)).toBeVisible();
    const start = await getMiddle(getPost(page));
    await finger.press(start);
    await finger.slideTo({ x: start.x, y: start.y - SWIPE_PX });
    await finger.release();

    await expect.poll(() => page.evaluate<number>(SCROLL_SCRIPT)).toBeGreaterThan(0);
    await expect(page).toHaveURL(new RegExp(`/calendrier\\?jour=${DAYS.target}$`, 'u'));
  });

  await test.step('phone: drops it on another day of the week, which stays on screen', async () => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await page.goto(`/calendrier?jour=${DAYS.target}`);
    await expect(getPost(page)).toBeVisible();
    const other = page.locator(`[data-drop-day]:not([data-drop-day="${DAYS.target}"])`).first();
    await holdPost({ page, finger });
    await finger.slideTo(await getMiddle(other));
    await expect(other).toBeInViewport({ ratio: 1 });
    expect(await findNewViolations(page)).toEqual([]);
    await finger.release();

    await expect(page.getByText(/^Publication déplacée au .* à 12\sh\s00\.$/u)).toBeVisible();
    await expect(getPost(page)).toHaveCount(0);
    await page.getByRole('status').getByRole('button', { name: 'Annuler' }).click();
    await expect(getPost(page)).toBeVisible();
  });

  await test.step('week: a long press drags the post, a tap opens its detail', async () => {
    await page.setViewportSize(TABLET_VIEWPORT);
    await page.goto(`/calendrier?vue=semaine&jour=${DAYS.target}`);
    await expect(getPost(page)).toBeVisible();
    const hours = page.locator(`[data-drop-row="hours"]:not([data-drop-day="${DAYS.target}"])`);
    const from = await getMiddle(getPost(page));
    const to = await getMiddle(hours.first());
    await holdPost({ page, finger });
    await finger.slideTo({ x: to.x, y: from.y });
    await finger.release();

    await expect(page.getByText(/^Publication déplacée au .* à 12\sh\s00\.$/u)).toBeVisible();
    await expect(hours.first().locator('[data-post-id]')).toBeVisible();
    await getPost(page).tap();
    await expect(page.getByRole('complementary', { name: POST_TEXT })).toBeVisible();
  });
});
