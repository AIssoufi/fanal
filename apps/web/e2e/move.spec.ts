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
const MOVE_ACCOUNT = {
  name: 'Nora Vidal',
  email: 'nora@atelier-vidal.fr',
  password: 'Deplacer2026',
  workspaceName: 'Atelier Vidal',
} as const satisfies E2eAccount;

/** Text of the post that the journey moves, short enough to be its name in the calendar. */
const POST_TEXT = 'Portrait de verrier.';

/** Window of a tablet held upright, that of the Tablet* mockups. */
const TABLET_VIEWPORT = { width: 834, height: 1194 };

/** Window of a phone, that of the Mobile* mockups. */
const PHONE_VIEWPORT = { width: 390, height: 844 };

/** Smallest side of a target, in pixels. */
const TARGET_PX = 44;

/** Time left to the entrance of a dialog, in milliseconds. */
const ENTRANCE_TIMEOUT_MS = 2000;

/** Height of a field and of the main button on a phone, in pixels. */
const PHONE_CONTROL_PX = 48;

/** Days after today of the post, of a day of another week and of the last day it moves to. */
const DAYS = { start: 2, otherWeek: 10, tablet: 3, phone: 4 } as const;

/** Name of « Déplacer » on the row or the card of the post, whose quotes hold their spaces. */
const NAMED_MOVE_BUTTON = /^Déplacer «\sPortrait de verrier\.\s»$/u;

/**
 * Finds the dialog.
 *
 * @param page Page of the browser.
 * @returns « Déplacer la publication ».
 */
function getDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Déplacer la publication' });
}

/**
 * Checks that each button is a target large enough.
 *
 * @param buttons The buttons, those on screen.
 */
async function expectLargeTargets(buttons: Locator) {
  // A dialog grows while it opens: its buttons have their size once its entrance is over.
  await expect(async () => {
    for (const button of await buttons.all()) {
      const box = await button.boundingBox();
      expect(Math.round(box?.height ?? 0)).toBeGreaterThanOrEqual(TARGET_PX);
      expect(Math.round(box?.width ?? 0)).toBeGreaterThanOrEqual(TARGET_PX);
    }
  }).toPass({ timeout: ENTRANCE_TIMEOUT_MS });
}

test('moves a post from the week, a tablet and a phone', async ({ page, request }) => {
  await signUpThroughApi({ request, account: MOVE_ACCOUNT });
  await signInThroughApi({ page, account: MOVE_ACCOUNT });
  const dialog = getDialog(page);
  const detail = page.getByRole('complementary', { name: POST_TEXT });
  const detailMove = detail.getByRole('button', { name: 'Déplacer' });
  const undo = page.getByRole('status').getByRole('button', { name: 'Annuler' });

  await test.step('schedules a post', async () => {
    await connectLinkedInPage(page);
    await page.goto('/publier');
    await writePost({ page, text: POST_TEXT });
    await page.getByLabel('Date').fill(parisDay(DAYS.start));
    await page.getByLabel('Heure').fill('12:00');
    await page.locator('main header').first().getByRole('button', { name: 'Programmer' }).click();
    await expect(page.getByRole('dialog', { name: 'Publication programmée' })).toBeVisible();
  });

  await test.step('opens the dialog with the keyboard, and Escape gives the focus back', async () => {
    await page.goto(`/calendrier?vue=semaine&jour=${parisDay(DAYS.start)}`);
    await page
      .getByRole('main')
      .getByRole('button', { name: new RegExp(POST_TEXT, 'u') })
      .first()
      .click();
    await detailMove.focus();
    await expectLargeTargets(detailMove);
    await page.keyboard.press('Enter');

    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Date')).toBeFocused();
    await expectLargeTargets(dialog.getByRole('button'));
    expect(await findAxeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(detailMove).toBeFocused();
  });

  await test.step('refuses a past date', async () => {
    await page.keyboard.press('Space');
    await dialog.getByLabel('Date').fill(parisDay(-1));
    await dialog.getByRole('button', { name: 'Déplacer' }).click();

    await expect(dialog.getByText(/^Cette heure est passée\./u)).toBeVisible();
    await expect(dialog.getByLabel('Heure')).toBeFocused();
    expect(await findAxeViolations(page)).toEqual([]);
  });

  await test.step('moves it to another week with Enter, then undoes it', async () => {
    await dialog.getByLabel('Date').fill(parisDay(DAYS.otherWeek));
    await dialog.getByLabel('Heure').press('Enter');

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`jour=${parisDay(DAYS.otherWeek)}`, 'u'));
    await expect(detailMove).toBeFocused();
    expect(await findAxeViolations(page)).toEqual([]);
    await undo.click();

    await expect(page.getByText(/^Déplacement annulé/u)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`jour=${parisDay(DAYS.start)}`, 'u'));
    await expect(detail).toBeVisible();
  });

  await test.step('moves it from the day panel of a tablet', async () => {
    await page.setViewportSize(TABLET_VIEWPORT);
    await page.goto(`/calendrier?jour=${parisDay(DAYS.start)}`);
    const move = page.getByRole('button', { name: NAMED_MOVE_BUTTON });
    await expect(move).toBeVisible();
    await expectLargeTargets(move);
    await move.click();
    await expect(dialog.getByLabel('Date')).toBeFocused();
    await dialog.getByRole('button', { name: 'Annuler' }).click();
    await expect(move).toBeFocused();

    await move.click();
    await dialog.getByLabel('Date').fill(parisDay(DAYS.tablet));
    await dialog.getByRole('button', { name: 'Déplacer' }).click();

    await expect(page.getByText(/^Publication déplacée au/u)).toBeVisible();
    await expect(page.getByText('Rien de prévu ce jour-là.')).toBeVisible();
    await expect(page.locator('h2:focus')).toHaveCount(1);
  });

  await test.step('moves it from its card on a phone, in a panel', async () => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await page.goto(`/calendrier?jour=${parisDay(DAYS.tablet)}`);
    const move = page.getByRole('button', { name: NAMED_MOVE_BUTTON });
    await expect(move).toBeVisible();
    await expectLargeTargets(move);
    await move.click();

    await expect(dialog).toBeVisible();
    const submit = dialog.getByRole('button', { name: 'Déplacer' });
    // The panel sits at the bottom of the screen, once its entrance is over.
    await expect
      .poll(async () => {
        const box = await dialog.boundingBox();
        return Math.round((box?.y ?? 0) + (box?.height ?? 0));
      })
      .toBe(PHONE_VIEWPORT.height);
    for (const control of [dialog.getByLabel('Date'), dialog.getByLabel('Heure'), submit]) {
      const box = await control.boundingBox();
      expect(Math.round(box?.height ?? 0)).toBe(PHONE_CONTROL_PX);
    }
    await expect(dialog.getByRole('button', { name: 'Annuler' })).toBeHidden();
    await expectLargeTargets(dialog.getByRole('button'));
    expect(await findAxeViolations(page)).toEqual([]);

    await dialog.getByLabel('Date').fill(parisDay(DAYS.phone));
    await submit.click();

    await expect(page.getByText(/^Publication déplacée au/u)).toBeVisible();
    await expect(page.locator('h2:focus')).toHaveCount(1);
  });
});
