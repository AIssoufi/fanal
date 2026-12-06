import type { Meta, StoryObj } from '@storybook/react-vite';

import { ICON_NAMES } from '../Icon/utils';
import { Banner } from './Banner';
import { BANNER_TONES } from './constants';

/** Stories of the Banner component, with the network banners of the SystemFeedback mockup. */
const meta = {
  title: 'Composants/Retours/Banner',
  component: Banner,
  args: {
    message:
      'Connexion perdue. Vos modifications restent sur cet appareil et partiront au retour du réseau.',
    icon: 'wifiOff',
    actionLabel: 'Réessayer',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: BANNER_TONES },
    icon: { control: 'select', options: ICON_NAMES },
  },
} satisfies Meta<typeof Banner>;

export default meta;

/** A story of the Banner component. */
type Story = StoryObj<typeof meta>;

/** A lasting state the user should know about, with a way out. */
export const Notice: Story = {
  name: 'Information',
};

/** A state that is over. */
export const Success: Story = {
  name: 'Succès',
  args: {
    tone: 'success',
    icon: 'check',
    message: 'De nouveau en ligne. 2 modifications synchronisées.',
    actionLabel: undefined,
  },
};
