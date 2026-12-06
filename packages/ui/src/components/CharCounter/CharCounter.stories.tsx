import type { Meta, StoryObj } from '@storybook/react-vite';

import { NETWORK_IDS } from '../../constants/networks';
import { CharCounter } from './CharCounter';

/** Stories of the CharCounter component, under and past the limit. */
const meta = {
  title: 'Composants/Formulaires/CharCounter',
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
  name: 'Sous la limite',
  args: { network: 'linkedin', count: 212 },
};

/** Past the limit: danger colors and a sentence for screen readers. */
export const OverLimit: Story = {
  name: 'Au-delà de la limite',
  args: { network: 'x', count: 292 },
};
