# @fanal/tokens

The design tokens of [Fanal](https://github.com/AIssoufi/fanal), a social media post scheduler: colors, shadows, fonts, text styles, spacing, radii, motion and sizes, in a light and a dark theme. They are generated from the `tokens.json` file of the design system and compiled with [vanilla-extract](https://vanilla-extract.style): the package holds plain JavaScript and CSS, so an app needs no vanilla-extract compiler to use them.

The components built on them are [`@fanal/ui`](https://www.npmjs.com/package/@fanal/ui). The [Storybook](https://storybook.issoufi.fr) shows every token.

## Install

Building something of your own on `@fanal/tokens` needs the agreement of the author: read the [license](#license) first.

```sh
npm install @fanal/tokens
```

The package is an ES module. It needs a bundler that imports CSS from JavaScript, such as Vite or webpack, and for its types the `bundler` module resolution of TypeScript (`"moduleResolution": "bundler"`).

## Use

Load the fonts and the theme once, at the entry of the app, then put a theme class on the root element:

```ts
import '@fanal/tokens/fonts';
import '@fanal/tokens/theme.css';

import { lightTheme } from '@fanal/tokens';

document.documentElement.classList.add(lightTheme);
```

Every element under that class reads the values of the theme. `darkTheme` gives the dark ones.

Read the tokens through `vars`, the theme contract: each token is a CSS variable, such as `var(--s6slly9)` for `vars.color.accent`. Use it in vanilla-extract style files or in inline styles:

```ts
import { vars } from '@fanal/tokens';
import { style } from '@vanilla-extract/css';

export const card = style({
  background: vars.color.surface,
  borderRadius: vars.radius.lg,
  padding: vars.space[6],
  boxShadow: vars.shadow.raised,
});
```

## Entry points

| Import                    | What it gives                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| `@fanal/tokens`           | `vars`, the theme contract; `lightTheme` and `darkTheme`, the classes of the themes; `themeValues` |
| `@fanal/tokens/theme.css` | The CSS of the two theme classes                                                                   |
| `@fanal/tokens/fonts`     | Inter and Space Grotesk, self-hosted from Fontsource, in the weights of the tokens                 |
| `@fanal/tokens/values`    | `themeValues` alone: the raw values of each theme, for code that reads no CSS variables            |

## Versions

The package follows [semantic versioning](https://semver.org). Before 1.0, a minor version may break the API. The [releases](https://github.com/AIssoufi/fanal/releases) list the changes of each version.

## License

`@fanal/tokens` is under the [PolyForm Strict License 1.0.0](https://github.com/AIssoufi/fanal/blob/main/LICENSE). In short:

- **You may** read the code, download it and run it, for any noncommercial purpose: to study it or to try it, for example.
- **You may not** change it, publish it again or sell it, in whole or in part, without the agreement of the author, [Adam Issoufi](https://github.com/AIssoufi).
- **Building something of your own on it**, such as an app or another package, needs that agreement too.

The Inter and Space Grotesk fonts, which the package installs from Fontsource, are the work of others and keep their own license, the [SIL Open Font License](https://openfontlicense.org).

This summary does not replace the license: its text alone counts. Each version of the package keeps the license it was published with.
