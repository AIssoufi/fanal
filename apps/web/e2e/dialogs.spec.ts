import { expect, type Page, test } from '@playwright/test';

import { NAVIGATION_ACCOUNT } from './constants';
import { signInThroughApi } from './utils';

/** A point of the veil, left of the dialog and over the content of the page. */
const VEIL_POINT = { x: 320, y: 360 } as const;

/** Upward wheel distance, in pixels: more than enough to move a page scrolled to the dialog. */
const WHEEL_UP_PX = -600;

/**
 * Script that reads, in the page, how far it is scrolled, in pixels. It is a string: the journeys
 * are typed without the DOM.
 */
const PAGE_SCROLL_SCRIPT = 'document.documentElement.scrollTop';

/** How far the page is scrolled, in pixels. */
async function readPageScroll(page: Page): Promise<number> {
  return page.evaluate<number>(PAGE_SCROLL_SCRIPT);
}

test.describe('Dialogs', () => {
  test.beforeEach(async ({ page }) => {
    await signInThroughApi({ page, account: NAVIGATION_ACCOUNT });
  });

  test('keep the page still behind their veil, and give it back where it was', async ({ page }) => {
    await page.goto('/publier');
    const createThread = page.getByRole('button', { name: 'Créer un fil' });
    await createThread.scrollIntoViewIfNeeded();
    const scrollBefore = await readPageScroll(page);
    expect(scrollBefore).toBeGreaterThan(0);

    const threadDialog = page.getByRole('dialog', { name: 'Créer un fil' });
    await createThread.click();
    await expect(threadDialog).toBeVisible();
    await page.mouse.move(VEIL_POINT.x, VEIL_POINT.y);
    await page.mouse.wheel(0, WHEEL_UP_PX);

    // Closing takes longer than a wheel scroll: a page that moved would show it by then.
    await threadDialog.getByRole('button', { name: 'Annuler' }).click();
    await expect(threadDialog).toBeHidden();
    expect(await readPageScroll(page)).toBe(scrollBefore);

    // Without a dialog, the same wheel scrolls the page.
    await page.mouse.wheel(0, WHEEL_UP_PX);
    await expect.poll(() => readPageScroll(page)).toBeLessThan(scrollBefore);
  });
});
