import type { Meta, StoryObj } from '@storybook/react-vite';

import { NETWORK_IDS } from '../../constants/networks';
import { CharCounter } from './CharCounter';

/** Stories of the CharCounter component, under and past the limit. */
const meta = {
  title: 'Components/CharCounter',
  component: CharCounter,
  argTypes: {
    network: { control: 'select', options: NETWORK_IDS },
  },
} satisfies Meta<typeof CharCounter>;

export default meta;

/** A story of the CharCounter component. */
type Story = StoryObj<typeof meta>;

/** Within the limit. */
export const WithinLimit: Story = {
  args: { network: 'linkedin', count: 212 },
};

/** Past the limit: danger colors and a sentence for screen readers. */
export const OverLimit: Story = {
  args: { network: 'x', count: 292 },
};
