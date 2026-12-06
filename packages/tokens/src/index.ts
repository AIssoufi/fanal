/**
 * Entry point of `@fanal/tokens`: the vanilla-extract theme generated from
 * `docs/design-system/tokens.json`.
 *
 * - `vars`: the theme contract, to read every token in `.css.ts` files.
 * - `lightTheme`, `darkTheme`: classes that set the token values on an element and its subtree.
 * - `themeValues`: the raw values of each theme, for documentation pages.
 *
 * The fonts are a separate entry point, `@fanal/tokens/fonts`, imported once by each app. The raw
 * values alone are `@fanal/tokens/values`, for code that vanilla-extract does not compile, such as
 * the interface of Storybook.
 */
export { themeValues } from './generated/tokens';
export { vars } from './theme/contract.css';
export { darkTheme, lightTheme } from './theme/themes.css';
