import type { Meta, StoryObj } from '@storybook/react-vite';

import { Callout } from './Callout';
import { CALLOUT_TONES } from './constants';

/** Stories of the Callout component, with the error states of the DemoAccess mockup. */
const meta = {
  title: 'Components/Callout',
  component: Callout,
  args: {
    message: 'La démo ne répond pas pour le moment. Réessayez dans un instant.',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: CALLOUT_TONES },
  },
} satisfies Meta<typeof Callout>;

export default meta;

/** A story of the Callout component. */
type Story = StoryObj<typeof meta>;

/** A failure the user must notice, announced at once. */
export const Danger: Story = {};

/** A state to wait out, announced politely. */
export const Neutral: Story = {
  args: {
    tone: 'neutral',
    message: 'La démo n’est pas prête pour le moment. Réessayez dans quelques minutes.',
  },
};
