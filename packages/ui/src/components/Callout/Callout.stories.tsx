import type { Meta, StoryObj } from '@storybook/react-vite';

import { Callout } from './Callout';
import { CALLOUT_TONES } from './constants';

/** Stories of the Callout component, with the states of the DemoAccess and MobileDemo mockups. */
const meta = {
  title: 'Composants/Retours/Callout',
  component: Callout,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Message encadré sous l’action qu’il concerne, comme l’échec de «\u00a0Essayer la démo\u00a0», avec l’icône de son ton, un titre facultatif et la suite à donner.',
      },
      mockup: 'DemoAccess.dc.html',
      usage: {
        do: [
          'Sous l’action qu’il concerne, dans le contenu.',
          'Danger pour un échec, neutre pour un état à attendre, information pour un fait qui dure.',
          'La suite à donner sous le message, comme un lien.',
        ],
        dont: ['Un état de toute l’application\u00a0: utilisez un bandeau (Banner).'],
      },
      a11y: [
        'Danger\u00a0: annoncé tout de suite (`role="alert"`).',
        'Neutre et information\u00a0: annoncés poliment (`role="status"`).',
        'L’icône est décorative\u00a0: le message dit ce qui se passe.',
      ],
      tokens: [
        'danger-tint',
        'danger',
        'ground',
        'ink-soft',
        'accent-tint',
        'accent-strong',
        'radius-lg',
      ],
      variantColumns: 2,
    },
  },
  args: {
    message: 'La démo ne répond pas pour le moment. Réessayez dans un instant.',
  },
  argTypes: {
    message: { description: 'Message à montrer' },
    title: { description: 'Ligne courte au-dessus du message, en demi-gras' },
    tone: {
      control: 'inline-radio',
      options: CALLOUT_TONES,
      description:
        'Ton\u00a0: `danger` pour un échec, `neutral` pour un état à attendre, `info` pour un fait qui dure',
    },
    className: { description: 'Classe ajoutée à l’encadré, pour le placer' },
    children: { description: 'La suite à donner, sous le message, comme un lien' },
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
