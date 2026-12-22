import type { Meta, StoryObj } from '@storybook/react-vite';

import { Spinner } from './Spinner';

/** Stories of the Spinner component, the mark of the loading button of the DemoAccess mockup. */
const meta = {
  title: 'Composants/Retours/Spinner',
  component: Spinner,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Marque qui tourne pendant une attente, comme dans un bouton qui envoie sa requête, dans la couleur du texte autour.',
      },
      mockup: 'DemoAccess.dc.html',
      usage: {
        do: [
          'Dans un bouton en chargement, à la place de son icône.',
          'Avec un texte qui dit l’attente, ou dans un conteneur `aria-busy`.',
        ],
        dont: [
          'Une marque seule, sans texte ni `aria-busy`\u00a0: l’attente ne serait pas annoncée.',
        ],
      },
      a11y: [
        'Décorative (`aria-hidden`)\u00a0: le texte voisin ou l’`aria-busy` du conteneur dit l’attente.',
        'Ne tourne plus quand l’utilisateur demande moins d’animations.',
      ],
    },
  },
  argTypes: {
    className: { description: 'Classe ajoutée à la marque, pour changer sa taille ou sa couleur' },
  },
} satisfies Meta<typeof Spinner>;

export default meta;

/** A story of the Spinner component. */
type Story = StoryObj<typeof meta>;

/** The mark turns in the color of the text around it, and stays still for less motion. */
export const Default: Story = {
  name: 'Principal',
};
