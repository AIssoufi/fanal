import type { Plugin } from 'vite';

/**
 * Fonts of the first screen: Inter in its regular and semibold weights, for the text and the
 * buttons, and Space Grotesk in semibold, for the titles. Fontsource names each file after its
 * family, subset, weight and style, before the hash of the build.
 */
export const FIRST_SCREEN_FONTS: readonly RegExp[] = [
  /(^|\/)inter-latin-400-normal-[\w-]+\.woff2$/u,
  /(^|\/)inter-latin-600-normal-[\w-]+\.woff2$/u,
  /(^|\/)space-grotesk-latin-600-normal-[\w-]+\.woff2$/u,
];

/** Parameters of {@link pickPreloadedFonts}. */
export interface PickPreloadedFontsParams {
  /** Files of the build, as Vite names them, such as `assets/inter-latin-400-normal-C38f.woff2`. */
  fileNames: readonly string[];
  /** Public path of the app, `/` by default. */
  base?: string;
}

/**
 * Picks the files of the fonts of the first screen among the files of a build.
 *
 * @returns Their addresses, in the order of the build, such as
 *   `/assets/inter-latin-400-normal-C38f.woff2`.
 * @example pickPreloadedFonts({ fileNames: Object.keys(bundle), base: '/' })
 */
export function pickPreloadedFonts({ fileNames, base = '/' }: PickPreloadedFontsParams): string[] {
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return fileNames
    .filter((fileName) => FIRST_SCREEN_FONTS.some((pattern) => pattern.test(fileName)))
    .map((fileName) => `${prefix}${fileName}`);
}

/**
 * Vite plugin that preloads the fonts of the first screen in the `index.html` of a build. Their
 * text then shows in its font from the start, instead of moving once the font arrives: Lighthouse
 * measured a layout shift of 0.2 on the dashboard of a phone without it.
 *
 * @returns The plugin, which runs on builds only.
 */
export function preloadFonts(): Plugin {
  let base = '/';
  return {
    name: 'fanal-preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, context) {
        const fileNames = Object.keys(context.bundle ?? {});
        return pickPreloadedFonts({ fileNames, base }).map((href) => ({
          tag: 'link',
          attrs: { rel: 'preload', href, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head',
        }));
      },
    },
  };
}
