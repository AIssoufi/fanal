import type { Meta, StoryObj } from '@storybook/react-vite';

import { NETWORK_IDS } from '../../constants/networks';
import { CharCounter } from './CharCounter';

/** Stories of the CharCounter component, under and past the limit. */
const meta = {
  title: 'Composants/Formulaires/CharCounter',
  component: CharCounter,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Pastille sous l’éditeur qui compte les caractères d’un texte pour un réseau, comme « X 292 / 280 ». Au-delà de la limite, elle passe en danger.',
      },
      mockup: 'Main.dc.html',
      usage: {
        do: [
          'Une pastille par réseau choisi, sous l’éditeur.',
          'La limite du réseau par défaut : X 280, TikTok 2 200, LinkedIn 3 000, YouTube 5 000, Facebook 63 206.',
        ],
        dont: ['Un compteur sous chaque message d’un fil : utilisez CharMeter.'],
      },
      a11y: [
        'Au-delà de la limite, une phrase masquée à l’écran l’explique : « Ce texte dépasse de 12 caractères la limite de X. »',
        'Le texte change de couleur en plus de la phrase : la couleur seule ne porte pas l’information.',
      ],
      tokens: ['surface-sunken', 'ink-soft', 'danger-tint', 'danger', 'radius-full'],
    },
  },
  argTypes: {
    network: {
      control: 'select',
      options: NETWORK_IDS,
      description: 'Réseau pour lequel le texte est compté',
    },
    count: { description: 'Caractères saisis ; une valeur négative ou non numérique compte 0' },
    limit: { description: 'Limite de caractères ; celle du réseau par défaut' },
    className: { description: 'Classe ajoutée à la pastille, pour la placer' },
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
