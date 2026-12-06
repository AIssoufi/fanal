import { themeValues, vars } from '@fanal/tokens';
import type { Meta, StoryObj } from '@storybook/react-vite';

import * as styles from './Tokens.stories.css';

/** Spacing and radii of the design tokens, until the page generated from tokens.json (T29b). */
const meta = {
  title: 'Fondations/Espacements et rayons',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/** A documentation page of the design tokens. */
type Story = StoryObj<typeof meta>;

/** Spacing steps of the 4 px grid. */
export const Spacing: Story = {
  name: 'Espacements',
  render: () => (
    <ul className={styles.list}>
      {Object.entries(vars.space).map(([key, cssVariable]) => (
        <li key={key} className={styles.row}>
          <span className={styles.spacingBar} style={{ width: cssVariable }} />
          <span className={styles.meta}>
            <span className={styles.name}>space-{key}</span>
            {themeValues.light.space[key as keyof typeof vars.space]}
          </span>
        </li>
      ))}
    </ul>
  ),
};

/** Corner radii, from controls to dialogs. */
export const Radius: Story = {
  name: 'Rayons',
  render: () => (
    <ul className={styles.list}>
      {Object.entries(vars.radius).map(([key, cssVariable]) => (
        <li key={key} className={styles.row}>
          <span className={styles.radiusBox} style={{ borderRadius: cssVariable }} />
          <span className={styles.meta}>
            <span className={styles.name}>radius-{key}</span>
            {themeValues.light.radius[key as keyof typeof vars.radius]}
          </span>
        </li>
      ))}
    </ul>
  ),
};
