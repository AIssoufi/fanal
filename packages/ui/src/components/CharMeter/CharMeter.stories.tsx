import type { Meta, StoryObj } from '@storybook/react-vite';

import { CharMeter } from './CharMeter';
import * as styles from './CharMeter.stories.css';

/** Stories of the CharMeter component, one per level, under a message of a thread on X. */
const meta = {
  title: 'Composants/Formulaires/CharMeter',
  component: CharMeter,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Jauge sous chaque message d’un fil, avec le compte et la limite à sa droite. Elle passe en alerte au-delà de 90 % de la limite, en danger au-delà de 100 %.',
      },
      mockup: 'Thread.dc.html',
      usage: {
        do: [
          'Une jauge sous chaque message d’un fil.',
          'Le réseau, pour nommer la limite dans la phrase de dépassement.',
        ],
        dont: ['Une jauge sous l’éditeur d’une publication simple\u00a0: utilisez CharCounter.'],
      },
      a11y: [
        'La jauge est décorative (`aria-hidden`)\u00a0: le compte écrit à côté porte l’information.',
        'Au-delà de la limite, une phrase masquée à l’écran explique le dépassement aux lecteurs d’écran.',
      ],
      tokens: [
        'surface-sunken',
        'accent',
        'warning',
        'danger',
        'danger-strong',
        'ink-muted',
        'radius-full',
      ],
      variantColumns: 2,
    },
  },
  args: { network: 'x' },
  argTypes: {
    count: {
      description: 'Caractères saisis\u00a0; une valeur négative ou non numérique compte 0',
    },
    limit: { description: 'Limite de caractères\u00a0; sans elle ni réseau, la jauge reste vide' },
    network: {
      description: 'Réseau du texte\u00a0; il nomme la limite dans la phrase de dépassement',
    },
    className: { description: 'Classe ajoutée à la ligne, pour la placer' },
  },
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
