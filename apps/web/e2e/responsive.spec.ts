import { expect, type Locator, type Page, test } from '@playwright/test';

import {
  type AppPage,
  COMPOSE_LINK,
  NAVIGATION_ACCOUNT,
  PROFILE_LINK,
  SIDEBAR_ENTRIES,
  type SidebarDestination,
  SUB_PAGES,
} from './constants';
import { expectPageShown, findAxeViolations, getNavigation, signInThroughApi } from './utils';

/** Window of a phone, that of the Mobile* mockups. */
const PHONE_VIEWPORT = { width: 390, height: 844 };

/** Window of a tablet held upright, that of the Tablet* mockups. */
const TABLET_VIEWPORT = { width: 834, height: 1194 };

const [DASHBOARD, , CALENDAR, DRAFTS, ACCOUNTS, STATS] = SIDEBAR_ENTRIES;

/** Page of the posts to review, which an admin reaches from the rail and the menu. */
const REVIEW_PAGE = {
  path: '/validation',
  title: 'Publications à valider',
  documentTitle: 'Fanal, publications à valider',
} as const satisfies AppPage;

/** Menu of a phone, behind the « Menu » tab. */
const MENU_PAGE = { path: '/menu', title: 'Menu', documentTitle: 'Fanal, menu' } as const;

/** Tabs of the tab bar, in the order of the MobileTabBar mockup, the composer aside. */
const TABS: readonly SidebarDestination[] = [
  { ...DASHBOARD, linkName: 'Accueil' },
  { ...CALENDAR, linkName: 'Calendrier' },
  { ...STATS, linkName: 'Stats' },
  { ...MENU_PAGE, linkName: 'Menu' },
];

/**
 * Sections of the menu for the admin of the journeys, whose workspace has no draft, no post to
 * review and no account to reconnect.
 */
const MENU_SECTIONS: readonly SidebarDestination[] = [
  { ...DRAFTS, linkName: 'Brouillons 0' },
  { ...ACCOUNTS, linkName: 'Comptes et équipe' },
  { ...REVIEW_PAGE, linkName: 'Publications à valider 0' },
  { ...PROFILE_LINK, linkName: 'Réglages et notifications' },
];

/** Entries of the tablet rail for an admin, in the order of the TabletRail mockup. */
const RAIL_ENTRIES: readonly SidebarDestination[] = [
  { ...DASHBOARD, linkName: 'Accueil' },
  { ...CALENDAR, linkName: 'Calendrier' },
  { ...DRAFTS, linkName: 'Brouillons' },
  { ...REVIEW_PAGE, linkName: 'À valider' },
  { ...STATS, linkName: 'Stats' },
  { ...ACCOUNTS, linkName: 'Comptes' },
];

/**
 * Script that measures, in the page, how far its content goes past the width of the window. It is
 * a string: the journeys are typed without the DOM.
 */
const OVERFLOW_SCRIPT =
  'document.documentElement.scrollWidth - document.documentElement.clientWidth';

/**
 * Checks that the page fits the width of the window, without a horizontal scroll.
 *
 * @param page Page of the browser, once it shows.
 */
async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate<number>(OVERFLOW_SCRIPT);
  expect(overflow).toBeLessThanOrEqual(0);
}

/** Height of a button on a phone, `control-xl`, in pixels. */
const PHONE_BUTTON_HEIGHT_PX = 48;

/** Height of a button on a tablet or a desktop, `control-lg`, in pixels. */
const BUTTON_HEIGHT_PX = 44;

/** Gap between the buttons of the password form, `space[2]`, in pixels. */
const PASSWORD_BUTTONS_GAP_PX = 8;

/** Decimal digits that two measures in pixels share, to ignore the rounding of the layout. */
const PIXEL_PRECISION = 0;

/** Box of an element on the page, in pixels. */
interface Box {
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  width: number;
  /** Height. */
  height: number;
}

/**
 * Measures an element that shows on the page.
 *
 * @param locator The element.
 * @returns Its box, in pixels.
 */
async function getBox(locator: Locator): Promise<Box> {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error(`No box for ${String(locator)}`);
  }
  return box;
}

/** Boxes of the open password form of the profile and of its two buttons. */
interface PasswordFormBoxes {
  /** The form. */
  form: Box;
  /** "Mettre à jour", the main button. */
  mainButton: Box;
  /** "Annuler". */
  cancelButton: Box;
}

/**
 * Opens the password form of the profile, then measures it and its two buttons.
 *
 * @param page Page of the browser, signed in with an account that has a password.
 * @returns The boxes of the form and of its buttons.
 */
async function measurePasswordForm(page: Page): Promise<PasswordFormBoxes> {
  await page.goto(PROFILE_LINK.path);
  await expectPageShown({ page, destination: PROFILE_LINK });
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Modifier le mot de passe' }).click();
  const form = main.locator('form').filter({ has: page.getByLabel('Mot de passe actuel') });

  return {
    form: await getBox(form),
    mainButton: await getBox(form.getByRole('button', { name: 'Mettre à jour' })),
    cancelButton: await getBox(form.getByRole('button', { name: 'Annuler' })),
  };
}

test.describe('Phone, 390 × 844', () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test.beforeEach(async ({ page }) => {
    await signInThroughApi({ page, account: NAVIGATION_ACCOUNT });
  });

  test('goes through the tabs, each page fitting the screen', async ({ page }) => {
    await page.goto('/');
    await expectPageShown({ page, destination: DASHBOARD });
    expect(await findAxeViolations(page)).toEqual([]);

    for (const tab of TABS) {
      const link = getNavigation(page).getByRole('link', { name: tab.linkName, exact: true });
      await link.click();

      await expectPageShown({ page, destination: tab });
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expectNoHorizontalScroll(page);
    }
  });

  test('opens each section of the menu, then signs out from it', async ({ page }) => {
    await page.goto(MENU_PAGE.path);
    await expectPageShown({ page, destination: MENU_PAGE });
    expect(await findAxeViolations(page)).toEqual([]);
    const sections = page.getByRole('navigation', { name: 'Autres sections' });

    for (const section of MENU_SECTIONS) {
      await sections.getByRole('link', { name: section.linkName, exact: true }).click();
      await expectPageShown({ page, destination: section });
      await expectNoHorizontalScroll(page);
      await page.goBack();
      await expectPageShown({ page, destination: MENU_PAGE });
    }

    await page
      .getByRole('link', {
        name: `${NAVIGATION_ACCOUNT.name} ${NAVIGATION_ACCOUNT.workspaceName} · Administrateur`,
      })
      .click();
    await expectPageShown({ page, destination: PROFILE_LINK });
    await page.goBack();

    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL('/connexion');
  });

  test('opens the editor without the tab bar, and leaves it with « Annuler »', async ({ page }) => {
    await page.goto('/');

    await getNavigation(page).getByRole('link', { name: COMPOSE_LINK.linkName }).click();

    await expectPageShown({ page, destination: COMPOSE_LINK });
    await expect(getNavigation(page)).toHaveCount(0);
    await expectNoHorizontalScroll(page);
    await page.getByRole('link', { name: 'Annuler' }).click();
    await expectPageShown({ page, destination: DASHBOARD });
  });

  test('shows the week in one column', async ({ page }) => {
    const [week] = SUB_PAGES;
    await page.goto(week.path);

    await expectPageShown({ page, destination: week });
    await expect(page.getByText('Aucune publication cette semaine.')).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('stacks the buttons of the password form across it (decision on #180)', async ({ page }) => {
    const { form, mainButton, cancelButton } = await measurePasswordForm(page);

    for (const button of [mainButton, cancelButton]) {
      expect(button.x).toBeCloseTo(form.x, PIXEL_PRECISION);
      expect(button.width).toBeCloseTo(form.width, PIXEL_PRECISION);
      expect(button.height).toBeCloseTo(PHONE_BUTTON_HEIGHT_PX, PIXEL_PRECISION);
    }
    expect(cancelButton.y).toBeCloseTo(
      mainButton.y + mainButton.height + PASSWORD_BUTTONS_GAP_PX,
      PIXEL_PRECISION,
    );
    await expectNoHorizontalScroll(page);
  });
});

test.describe('Tablet, 834 × 1194', () => {
  test.use({ viewport: TABLET_VIEWPORT });

  test.beforeEach(async ({ page }) => {
    await signInThroughApi({ page, account: NAVIGATION_ACCOUNT });
  });

  test('goes through the rail of an admin, each page fitting the screen', async ({ page }) => {
    await page.goto('/');
    await expectPageShown({ page, destination: DASHBOARD });
    expect(await findAxeViolations(page)).toEqual([]);

    for (const entry of RAIL_ENTRIES) {
      const link = getNavigation(page).getByRole('link', { name: entry.linkName, exact: true });
      await link.click();

      await expectPageShown({ page, destination: entry });
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expectNoHorizontalScroll(page);
    }
  });

  test('opens the composer and the profile from the rail', async ({ page }) => {
    await page.goto('/calendrier');

    await getNavigation(page).getByRole('link', { name: COMPOSE_LINK.linkName }).click();
    await expectPageShown({ page, destination: COMPOSE_LINK });
    await expectNoHorizontalScroll(page);

    await getNavigation(page)
      .getByRole('link', { name: `Mon profil, ${NAVIGATION_ACCOUNT.name}` })
      .click();
    await expectPageShown({ page, destination: PROFILE_LINK });
  });

  test('keeps the buttons of the password form side by side', async ({ page }) => {
    const { mainButton, cancelButton } = await measurePasswordForm(page);

    expect(cancelButton.y).toBeCloseTo(mainButton.y, PIXEL_PRECISION);
    expect(cancelButton.x).toBeCloseTo(
      mainButton.x + mainButton.width + PASSWORD_BUTTONS_GAP_PX,
      PIXEL_PRECISION,
    );
    expect(mainButton.height).toBeCloseTo(BUTTON_HEIGHT_PX, PIXEL_PRECISION);
    expect(cancelButton.height).toBeCloseTo(BUTTON_HEIGHT_PX, PIXEL_PRECISION);
  });
});
