import type { Meta, StoryObj } from '@storybook/react-vite';

import { ICON_NAMES } from '../Icon/utils';
import { Banner } from './Banner';
import { BANNER_TONES } from './constants';

/** Stories of the Banner component, with the network banners of the SystemFeedback mockup. */
const meta = {
  title: 'Composants/Retours/Banner',
  component: Banner,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Bandeau pleine largeur qui signale un état de l’application, comme une connexion perdue. Il reste tant que l’état dure, contrairement au message court.',
      },
      mockup: 'SystemFeedback.dc.html',
      usage: {
        do: [
          'Un état qui dure, avec une action pour en sortir\u00a0: «\u00a0Réessayer\u00a0».',
          'Le ton succès quand l’état prend fin.',
        ],
        dont: [
          'Le résultat d’une action\u00a0: utilisez un message court (Toast).',
          'L’échec d’un bouton précis\u00a0: utilisez un encadré (Callout) sous ce bouton.',
        ],
      },
      a11y: [
        'Annoncé poliment (`role="status"`).',
        'L’icône est décorative\u00a0: le message dit l’état.',
        'Action de 44 px de haut (`control-lg`)\u00a0; focus visible, anneau de 2 px.',
      ],
      tokens: [
        'nav',
        'on-nav',
        'nav-active',
        'signal',
        'accent-tint',
        'on-accent-tint',
        'control-lg',
        'radius-lg',
        'radius-sm',
      ],
      variantColumns: 1,
    },
  },
  args: {
    message:
      'Connexion perdue. Vos modifications restent sur cet appareil et partiront au retour du réseau.',
    icon: 'wifiOff',
    actionLabel: 'Réessayer',
  },
  argTypes: {
    message: { description: 'État à signaler' },
    tone: {
      control: 'inline-radio',
      options: BANNER_TONES,
      description: 'Ton\u00a0: `notice` pour un état qui dure, `success` pour un état terminé',
    },
    icon: {
      control: 'select',
      options: ICON_NAMES,
      description: 'Icône avant le message, décorative',
      table: { type: { summary: 'IconName' } },
    },
    actionLabel: { description: 'Texte de l’action\u00a0; sans lui, pas d’action' },
    onAction: { description: 'Appelée quand l’utilisateur presse l’action' },
    className: { description: 'Classe ajoutée au bandeau, pour le placer' },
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
