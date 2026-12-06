import type { Meta, StoryObj } from '@storybook/react-vite';

import { Callout } from './Callout';
import { CALLOUT_TONES } from './constants';

/** Stories of the Callout component, with the states of the DemoAccess and MobileDemo mockups. */
const meta = {
  title: 'Composants/Retours/Callout',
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
export const Danger: Story = {
  name: 'Danger',
};

/** A state to wait out, announced politely. */
export const Neutral: Story = {
  name: 'Neutre',
  args: {
    tone: 'neutral',
    message: 'La démo n’est pas prête pour le moment. Réessayez dans quelques minutes.',
  },
};

/** A lasting fact with its title, as « Démo partagée » in the phone menu of the demo. */
export const Info: Story = {
  name: 'Information',
  args: {
    tone: 'info',
    title: 'Démo partagée',
    message:
      'Les autres visiteurs voient vos changements, et tout revient à zéro chaque nuit. Rien ne part vraiment sur les réseaux.',
  },
};
