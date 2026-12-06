import { themeValues, vars } from '@fanal/tokens';
import type { Meta, StoryObj } from '@storybook/react-vite';

import * as styles from './Tokens.stories.css';

/** Typography of the design tokens, until the page generated from tokens.json (T29b). */
const meta = {
  title: 'Fondations/Typographie',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/** A documentation page of the design tokens. */
type Story = StoryObj<typeof meta>;

/** Typography styles, each shown with its own settings. */
export const Typography: Story = {
  name: 'Typographie',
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
