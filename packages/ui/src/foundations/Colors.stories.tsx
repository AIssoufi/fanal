import { themeValues, vars } from '@fanal/tokens';
import type { Meta, StoryObj } from '@storybook/react-vite';

import * as styles from './Tokens.stories.css';

/** Colors of the design tokens, until the page generated from tokens.json (T29b). */
const meta = {
  title: 'Fondations/Couleurs',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/** A documentation page of the design tokens. */
type Story = StoryObj<typeof meta>;

/** Colors of the current theme, with their light and dark values. */
export const Colors: Story = {
  name: 'Couleurs',
  render: () => (
    <ul className={styles.list}>
      {Object.entries(vars.color).map(([key, cssVariable]) => (
        <li key={key} className={styles.row}>
          <span className={styles.swatch} style={{ background: cssVariable }} />
          <span className={styles.meta}>
            <span className={styles.name}>{key}</span>
            {themeValues.light.color[key as keyof typeof vars.color]} /{' '}
            {themeValues.dark.color[key as keyof typeof vars.color]}
          </span>
        </li>
      ))}
    </ul>
  ),
};
