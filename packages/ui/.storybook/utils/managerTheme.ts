import { themeValues } from '@fanal/tokens/values';
import { create } from 'storybook/theming/create';

import { BRAND_IMAGE, BRAND_IMAGE_SIZE_PX, BRAND_NAME, CODE_FONT, SITE_URL } from '../constants';

/** Parameters of {@link formatBrandTitle} and {@link createManagerTheme}. */
export interface BrandParams {
  /** Version of `@fanal/ui`, shown beside the logo; left out when blank. */
  version?: string;
}

/** Characters that HTML must escape, with their entity. */
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapes a text for the HTML of the brand title.
 *
 * @param text The text to escape.
 * @returns The text, safe in HTML.
 */
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);
}

/**
 * Number of pixels of a token value such as `10px`, for the theme of Storybook, which takes
 * numbers; 0 for a value that is not a length in pixels.
 *
 * @param value The token value.
 * @returns Its pixels.
 */
export function pixelsOf(value: string | null | undefined): number {
  const pixels = Number.parseFloat(value ?? '');
  const isPixelLength = value?.trim().endsWith('px') === true && Number.isFinite(pixels);
  return isPixelLength ? pixels : 0;
}

/**
 * HTML of the brand of the sidebar: the logo, then the version on the right, as in the SbWelcome
 * mockup. Storybook shows the brand title as HTML when the theme has no `brandImage`.
 *
 * @param params The version of the kit.
 * @returns The HTML of the brand.
 * @example
 * formatBrandTitle({ version: '0.1.0' }); // '<span …><img …><span …>v0.1.0</span></span>'
 */
export function formatBrandTitle({ version }: BrandParams = {}): string {
  const { color, text, space } = themeValues.light;
  const logo = `<img src="${BRAND_IMAGE}" alt="${BRAND_NAME}" width="${String(BRAND_IMAGE_SIZE_PX.width)}" height="${String(BRAND_IMAGE_SIZE_PX.height)}" style="display:block">`;
  const trimmedVersion = version?.trim() ?? '';
  const versionLabel =
    trimmedVersion === ''
      ? ''
      : `<span style="font-size:${text.micro.fontSize};font-weight:${text.micro.fontWeight};color:${color.onNavMuted}">v${escapeHtml(trimmedVersion)}</span>`;
  return `<span style="display:flex;align-items:center;justify-content:space-between;gap:${space[3]};width:100%">${logo}${versionLabel}</span>`;
}

/**
 * Theme of the interface of Storybook, from the table « Thème de l'interface Storybook » of the
 * SbBrand mockup: dark like the navigation of the app, the chosen entry in `accent`, the active
 * tab underlined in `signal`. The values come from the light theme of the tokens. The panel of the
 * addons, which Storybook paints with `appContentBg`, stays dark as in the SbStory mockup, under
 * the white text of `textColor`.
 *
 * @param params The version of the kit, shown beside the logo.
 * @returns The theme, for `addons.setConfig({ theme })`.
 */
export function createManagerTheme({ version }: BrandParams = {}) {
  const { color, font, radius } = themeValues.light;
  return create({
    base: 'dark',
    brandTitle: formatBrandTitle({ version }),
    brandUrl: SITE_URL,
    brandTarget: '_self',
    appBg: color.nav,
    appContentBg: color.nav,
    appPreviewBg: color.ground,
    appBorderColor: color.navActive,
    appBorderRadius: pixelsOf(radius.md),
    barBg: color.nav,
    colorPrimary: color.signal,
    colorSecondary: color.accent,
    textColor: color.onNav,
    textMutedColor: color.onNavMuted,
    inputBg: color.navRaised,
    inputBorder: color.navActive,
    inputBorderRadius: pixelsOf(radius.md),
    fontBase: font.sans,
    fontCode: CODE_FONT,
  });
}
