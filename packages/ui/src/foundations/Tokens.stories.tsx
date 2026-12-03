import { themeValues, vars } from '@fanal/tokens';
import type { Meta, StoryObj } from '@storybook/react-vite';

import * as styles from './Tokens.stories.css';

/** Documentation pages of the design tokens, under Foundations. */
const meta = {
  title: 'Foundations/Tokens',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/** A documentation page of the design tokens. */
type Story = StoryObj<typeof meta>;

/** Colors of the current theme, with their light and dark values. */
export const Colors: Story = {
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

/** Typography styles, each shown with its own settings. */
export const Typography: Story = {
  render: () => (
    <ul className={styles.list}>
      {Object.entries(vars.text).map(([key, textStyle]) => {
        const values = themeValues.light.text[key as keyof typeof vars.text];
        return (
          <li key={key} className={styles.meta}>
            <span className={styles.name}>
              {key}: {values.fontSize} / {values.lineHeight}, {values.fontWeight}
            </span>
            <span style={{ ...textStyle, color: vars.color.ink }}>
              Sera publiée le jeudi 10 décembre à 09 h 30.
            </span>
          </li>
        );
      })}
    </ul>
  ),
};

/** Spacing steps of the 4 px grid. */
export const Spacing: Story = {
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
