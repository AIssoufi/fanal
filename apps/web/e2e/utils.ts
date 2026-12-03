import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

import { type AppPage, NAVIGATION_NAME } from './constants';

/** Value of `aria-current` on the link of the page shown. */
const CURRENT_PAGE_SELECTOR = '[aria-current="page"]';

/**
 * Finds the navigation that the page shows. The sidebar, the tablet rail and the mobile tab bar
 * share their name, and only the one that fits the window is visible: the locator fails when
 * none or several are.
 *
 * @param page Page of the browser.
 * @returns The visible navigation.
 */
export function getNavigation(page: Page): Locator {
  return page.getByRole('navigation', { name: NAVIGATION_NAME });
}

/**
 * Finds the entries of the list of the sidebar marked as the current page, leaving out the
 * button of the composer and the link of the profile.
 *
 * @param page Page of the browser.
 * @returns The current entries: one on the pages of the list and under them, none elsewhere.
 */
export function getCurrentEntries(page: Page): Locator {
  return getNavigation(page).getByRole('list').locator(CURRENT_PAGE_SELECTOR);
}

/** Parameters of {@link expectPageShown}. */
export interface ExpectPageShownParams {
  /** Page of the browser. */
  page: Page;
  /** Page that should be shown. */
  destination: AppPage;
}

/**
 * Waits for a page of the app to show: its address with its search parameters, its title and the
 * title of the tab.
 *
 * @example
 * await expectPageShown({ page, destination: PROFILE_LINK });
 */
export async function expectPageShown({ page, destination }: ExpectPageShownParams) {
  await expect(page).toHaveURL(destination.path);
  await expect(page.getByRole('heading', { level: 1, name: destination.title })).toBeVisible();
  await expect(page).toHaveTitle(destination.documentTitle);
}

/**
 * Runs axe on the whole page in the browser, which computes colors, so contrast is checked too.
 *
 * @param page Page of the browser, once it shows.
 * @returns One line per violation, "rule: help (elements)", empty when there is none.
 */
export async function findAxeViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
    return `${violation.id}: ${violation.help} (${targets})`;
  });
}
