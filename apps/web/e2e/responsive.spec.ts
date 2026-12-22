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

/** Gap between the date and the time of a phone, `space[4]`, in pixels. */
const SCHEDULE_FIELDS_GAP_PX = 16;

/** Narrowest password form whose buttons stand side by side, in pixels (decision on #182). */
const BUTTONS_ROW_MIN_WIDTH_PX = 340;

/**
 * Windows where the password form sits in the narrow side column of the profile: a wide tablet,
 * with the rail, and a small desktop, with the sidebar.
 */
const NARROW_FORM_VIEWPORTS = [
  { width: 1000, height: 900 },
  { width: 1280, height: 720 },
] as const;

/** Window of the Profile mockup, where the form is wide enough for its buttons on one line. */
const PROFILE_MOCKUP_VIEWPORT = { width: 1440, height: 900 };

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
 * Opens the password form of the profile.
 *
 * @param page Page of the browser, signed in with an account that has a password.
 * @returns The open form.
 */
async function openPasswordForm(page: Page): Promise<Locator> {
  await page.goto(PROFILE_LINK.path);
  await expectPageShown({ page, destination: PROFILE_LINK });
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Modifier le mot de passe' }).click();
  return main.locator('form').filter({ has: page.getByLabel('Mot de passe actuel') });
}

/**
 * Measures the open password form and its two buttons.
 *
 * @param form The form, from {@link openPasswordForm}.
 * @returns The boxes of the form and of its buttons.
 */
async function measurePasswordForm(form: Locator): Promise<PasswordFormBoxes> {
  return {
    form: await getBox(form),
    mainButton: await getBox(form.getByRole('button', { name: 'Mettre à jour' })),
    cancelButton: await getBox(form.getByRole('button', { name: 'Annuler' })),
  };
}

/** Parameters of {@link expectButtonsStacked} and {@link expectButtonsSideBySide}. */
interface ExpectButtonsParams {
  /** Boxes of the form and of its buttons. */
  boxes: PasswordFormBoxes;
  /** Height that the buttons take on this screen, in pixels. */
  buttonHeight: number;
}

/**
 * Checks that the buttons of the password form stack across it, the main one first.
 *
 * @param params The boxes and the height of the buttons.
 */
function expectButtonsStacked({ boxes, buttonHeight }: ExpectButtonsParams) {
  const { form, mainButton, cancelButton } = boxes;
  for (const button of [mainButton, cancelButton]) {
    expect(button.x).toBeCloseTo(form.x, PIXEL_PRECISION);
    expect(button.width).toBeCloseTo(form.width, PIXEL_PRECISION);
    expect(button.height).toBeCloseTo(buttonHeight, PIXEL_PRECISION);
  }
  expect(cancelButton.y).toBeCloseTo(
    mainButton.y + mainButton.height + PASSWORD_BUTTONS_GAP_PX,
    PIXEL_PRECISION,
  );
}

/**
 * Checks that the buttons of the password form stand side by side on one line, the main one first.
 *
 * @param params The boxes and the height of the buttons.
 */
function expectButtonsSideBySide({ boxes, buttonHeight }: ExpectButtonsParams) {
  const { mainButton, cancelButton } = boxes;
  expect(cancelButton.y).toBeCloseTo(mainButton.y, PIXEL_PRECISION);
  expect(cancelButton.x).toBeCloseTo(
    mainButton.x + mainButton.width + PASSWORD_BUTTONS_GAP_PX,
    PIXEL_PRECISION,
  );
  expect(mainButton.height).toBeCloseTo(buttonHeight, PIXEL_PRECISION);
  expect(cancelButton.height).toBeCloseTo(buttonHeight, PIXEL_PRECISION);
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

  test('puts the date and the time side by side in « Quand publier ? » (#285)', async ({
    page,
  }) => {
    await page.goto(COMPOSE_LINK.path);
    await page.getByRole('button', { name: /^Programmation/u }).click();
    const panel = page.getByRole('dialog', { name: 'Quand publier\u00a0?' });

    const date = await getBox(panel.getByLabel('Date', { exact: true }));
    const time = await getBox(panel.getByLabel('Heure', { exact: true }));
    const timeZone = await getBox(panel.getByLabel('Fuseau horaire'));

    expect(time.y).toBeCloseTo(date.y, PIXEL_PRECISION);
    expect(time.width).toBeCloseTo(date.width, PIXEL_PRECISION);
    expect(time.x).toBeCloseTo(date.x + date.width + SCHEDULE_FIELDS_GAP_PX, PIXEL_PRECISION);
    expect(timeZone.y).toBeGreaterThan(date.y + date.height);
    expect(timeZone.x).toBeCloseTo(date.x, PIXEL_PRECISION);
    expect(timeZone.x + timeZone.width).toBeCloseTo(time.x + time.width, PIXEL_PRECISION);
    await expectNoHorizontalScroll(page);
  });

  test('shows the week in one column', async ({ page }) => {
    const [week] = SUB_PAGES;
    await page.goto(week.path);

    await expectPageShown({ page, destination: week });
    await expect(page.getByText('Aucune publication cette semaine.')).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('stacks the buttons of the password form across it (decision on #180)', async ({ page }) => {
    const form = await openPasswordForm(page);

    expectButtonsStacked({
      boxes: await measurePasswordForm(form),
      buttonHeight: PHONE_BUTTON_HEIGHT_PX,
    });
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
    const form = await openPasswordForm(page);

    expectButtonsSideBySide({
      boxes: await measurePasswordForm(form),
      buttonHeight: BUTTON_HEIGHT_PX,
    });
  });
});

test.describe('Password form in the side column of the profile', () => {
  test.beforeEach(async ({ page }) => {
    await signInThroughApi({ page, account: NAVIGATION_ACCOUNT });
  });

  test('stacks its buttons while the form is under 340 px, side by side beyond (decision on #182)', async ({
    page,
  }) => {
    const form = await openPasswordForm(page);

    for (const viewport of NARROW_FORM_VIEWPORTS) {
      await page.setViewportSize(viewport);
      const boxes = await measurePasswordForm(form);

      expect(boxes.form.width).toBeLessThan(BUTTONS_ROW_MIN_WIDTH_PX);
      expectButtonsStacked({ boxes, buttonHeight: BUTTON_HEIGHT_PX });
    }

    await page.setViewportSize(PROFILE_MOCKUP_VIEWPORT);
    const boxes = await measurePasswordForm(form);

    expect(boxes.form.width).toBeGreaterThanOrEqual(BUTTONS_ROW_MIN_WIDTH_PX);
    expectButtonsSideBySide({ boxes, buttonHeight: BUTTON_HEIGHT_PX });
  });
});
