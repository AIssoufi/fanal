import type { Meta, StoryObj } from '@storybook/react-vite';

import { CharMeter } from './CharMeter';
import * as styles from './CharMeter.stories.css';

/** Stories of the CharMeter component, one per level, under a message of a thread on X. */
const meta = {
  title: 'Composants/Formulaires/CharMeter',
  component: CharMeter,
  args: { network: 'x' },
  decorators: [
    (Story) => (
      <div className={styles.frame}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CharMeter>;

export default meta;

/** A story of the CharMeter component. */
type Story = StoryObj<typeof meta>;

/** Within the limit. */
export const WithinLimit: Story = {
  name: 'Sous la limite',
  args: { count: 112 },
};

/** Past 90 % of the limit: warning. */
export const NearLimit: Story = {
  name: 'Près de la limite',
  args: { count: 261 },
};

/** Past the limit: danger, and a sentence for screen readers. */
export const OverLimit: Story = {
  name: 'Au-delà de la limite',
  args: { count: 292 },
};
