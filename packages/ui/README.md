# @fanal/ui

The React components of [Fanal](https://github.com/AIssoufi/fanal), a social media post scheduler: buttons, fields, cards, dialogs, toasts, network badges and the other pieces of its design system. They are styled with the tokens of [`@fanal/tokens`](https://www.npmjs.com/package/@fanal/tokens) and compiled with [vanilla-extract](https://vanilla-extract.style): the package holds plain JavaScript and CSS, so an app needs no vanilla-extract compiler to use them.

The [Storybook](https://storybook.issoufi.fr) shows every component, its variants and its states, with the guides of the design system.

## Install

```sh
npm install @fanal/ui @fanal/tokens react react-dom
```

It needs React 19. The package is an ES module: it needs a bundler that imports CSS from JavaScript, such as Vite or webpack, and for its types the `bundler` module resolution of TypeScript (`"moduleResolution": "bundler"`).

## Set up

Load the fonts, the theme and the styles once, at the entry of the app, then put a theme class on the root element:

```ts
import '@fanal/tokens/fonts';
import '@fanal/tokens/theme.css';
import '@fanal/ui/global.css';
import '@fanal/ui/components.css';

import { lightTheme } from '@fanal/tokens';

document.documentElement.classList.add(lightTheme);
```

`@fanal/ui/global.css` is the reset and the base styles of a Fanal page: margins, box sizing, and the background, color and font of the body. Leave it out to keep the ones of the app; the components only need `components.css` and a theme class on one of their ancestors. `darkTheme` gives the dark theme.

## Use

```tsx
import { Button, TextField } from '@fanal/ui';

export function SignInForm() {
  return (
    <form>
      <TextField label="Email address" type="email" autoComplete="email" />
      <Button type="submit" variant="primary">
        Sign in
      </Button>
    </form>
  );
}
```

The components take the props of the HTML element they render, plus their own, and accept a `className`. Their types document each prop.

| Group    | Components                                                                  |
| -------- | --------------------------------------------------------------------------- |
| Actions  | `Button`, `IconButton`, `SegmentedControl`, `NavItem`                       |
| Forms    | `TextField`, `TextArea`, `Field`, `CharCounter`, `CharMeter`, `AccountChip` |
| Content  | `Card`, `CardStat`, `CalendarEvent`, `StatusPill`, `NetworkBadge`           |
| Feedback | `Banner`, `Callout`, `Toast`, `Spinner`                                     |
| Overlays | `Dialog`, with the `useModalDialog` hook                                    |
| Brand    | `Icon`, `LogoMark`                                                          |

The package also exports the lists behind them (`NETWORKS`, `POST_STATUSES`, `BUTTON_VARIANTS`…), their helpers (`getCountLevel`, `formatCount`…) and the recipes of some components, such as `buttonRecipe`, to give a link the look of a button.

## Entry points

| Import                     | What it gives                                                                           |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `@fanal/ui`                | The components, their constants and their helpers                                       |
| `@fanal/ui/components.css` | The styles of the components                                                            |
| `@fanal/ui/global.css`     | The reset and the base styles of a page                                                 |
| `@fanal/ui/styles`         | Constants, media queries and `lineClamp`, for the style files of the app, without React |

## Versions

The package follows [semantic versioning](https://semver.org). Before 1.0, a minor version may break the API. The [releases](https://github.com/AIssoufi/fanal/releases) list the changes of each version.

## License

[PolyForm Noncommercial 1.0.0](https://github.com/AIssoufi/fanal/blob/main/LICENSE): free for any noncommercial purpose, such as personal projects, study, research or the work of a noncommercial organization. Any commercial use needs the agreement of the author, [Adam Issoufi](https://github.com/AIssoufi).
