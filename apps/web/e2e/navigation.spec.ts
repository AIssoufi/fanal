import { expect, test } from '@playwright/test';

import {
  COMPOSE_LINK,
  NOT_FOUND_PAGE,
  PROFILE_LINK,
  NAVIGATION_ACCOUNT,
  SIDEBAR_ENTRIES,
  SUB_PAGES,
} from './constants';
import {
  expectPageShown,
  findAxeViolations,
  getCurrentEntries,
  getNavigation,
  signInThroughApi,
} from './utils';

/** Entries of the list in the order of a visit from the dashboard, which ends back home. */
const VISIT_ORDER = [...SIDEBAR_ENTRIES.slice(1), SIDEBAR_ENTRIES[0]];

/** Every page that a link of the sidebar leads to, once each. */
const SIDEBAR_PAGES = [...SIDEBAR_ENTRIES, PROFILE_LINK];

test.describe('Sidebar', () => {
  // The pages of the sidebar need a session: each test opens its own.
  test.beforeEach(async ({ page }) => {
    await signInThroughApi({ page, account: NAVIGATION_ACCOUNT });
  });

  test('goes through every entry of the list, marking the current one', async ({ page }) => {
    await page.goto('/');

    for (const entry of VISIT_ORDER) {
      const link = getNavigation(page).getByRole('link', { name: entry.linkName, exact: true });
      await link.click();

      await expectPageShown({ page, destination: entry });
      await expect(getCurrentEntries(page)).toHaveCount(1);
      await expect(link).toHaveAttribute('aria-current', 'page');
    }
  });

  test('opens the composer from its button', async ({ page }) => {
    await page.goto('/calendrier');

    await getNavigation(page).getByRole('link', { name: COMPOSE_LINK.linkName }).click();

    await expectPageShown({ page, destination: COMPOSE_LINK });
    await expect(getCurrentEntries(page)).toHaveAccessibleName('Publications');
  });

  test('opens the profile from the workspace card, with no entry of the list current', async ({
    page,
  }) => {
    await page.goto('/');

    await getNavigation(page).getByRole('link', { name: PROFILE_LINK.linkName }).click();

    await expectPageShown({ page, destination: PROFILE_LINK });
    await expect(getCurrentEntries(page)).toHaveCount(0);
  });

  test('follows the back and forward buttons of the browser', async ({ page }) => {
    const [dashboard, , calendar, drafts] = SIDEBAR_ENTRIES;
    await page.goto(dashboard.path);
    await getNavigation(page).getByRole('link', { name: calendar.linkName }).click();
    await expectPageShown({ page, destination: calendar });
    await getNavigation(page).getByRole('link', { name: drafts.linkName }).click();
    await expectPageShown({ page, destination: drafts });

    await page.goBack();
    await expectPageShown({ page, destination: calendar });
    await expect(getCurrentEntries(page)).toHaveAccessibleName(calendar.linkName);

    await page.goBack();
    await expectPageShown({ page, destination: dashboard });
    await expect(getCurrentEntries(page)).toHaveAccessibleName(dashboard.linkName);

    await page.goForward();
    await expectPageShown({ page, destination: calendar });
    await expect(getCurrentEntries(page)).toHaveAccessibleName(calendar.linkName);
  });

  for (const destination of SIDEBAR_PAGES) {
    test(`opens ${destination.path} from its address, with the sidebar alone and no axe violation`, async ({
      page,
    }) => {
      await page.goto(destination.path);

      await expectPageShown({ page, destination });
      // The rail and the tab bar share the name of the sidebar: hidden, they are left out.
      await expect(getNavigation(page)).toHaveCount(1);
      await expect(getNavigation(page).getByText(NAVIGATION_ACCOUNT.workspaceName)).toBeVisible();
      expect(await findAxeViolations(page)).toEqual([]);
    });
  }

  for (const subPage of SUB_PAGES) {
    test(`keeps ${subPage.currentEntryName} current on ${subPage.path}`, async ({ page }) => {
      await page.goto(subPage.path);

      await expectPageShown({ page, destination: subPage });
      await expect(getCurrentEntries(page)).toHaveAccessibleName(subPage.currentEntryName);
    });
  }

  test('leaves the sidebar out of the page of an unknown address', async ({ page }) => {
    await page.goto(NOT_FOUND_PAGE.path);

    await expectPageShown({ page, destination: NOT_FOUND_PAGE });
    await expect(page.getByRole('navigation')).toHaveCount(0);
    expect(await findAxeViolations(page)).toEqual([]);
  });
});
