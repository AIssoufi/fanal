import type { Meta, StoryObj } from '@storybook/react-vite';

import { TOAST_TONES } from './constants';
import { Toast } from './Toast';

/** Stories of the Toast component, with the notifications of the SystemFeedback mockup. */
const meta = {
  title: 'Composants/Retours/Toast',
  component: Toast,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Message court sur le résultat d’une action, avec un titre et une action facultatifs\u00a0: «\u00a0Brouillon enregistré · Annuler\u00a0».',
      },
      mockup: 'SystemFeedback.dc.html',
      usage: {
        do: [
          'Le résultat d’une action, en quelques mots\u00a0: «\u00a0Brouillon enregistré\u00a0».',
          'Une action pour revenir en arrière ou réessayer\u00a0: «\u00a0Annuler\u00a0», «\u00a0Réessayer\u00a0».',
        ],
        dont: [
          'Un état qui dure\u00a0: utilisez un bandeau (Banner).',
          'Une question qui attend une réponse\u00a0: utilisez un dialogue.',
        ],
      },
      a11y: [
        'Échec annoncé tout de suite (`role="alert"`), les autres poliment (`role="status"`).',
        'Le point de couleur est décoratif.',
        'Action de 44 px de haut (`control-lg`)\u00a0; focus visible, anneau de 2 px.',
      ],
      tokens: [
        'surface',
        'ink',
        'ink-soft',
        'border',
        'accent',
        'danger',
        'danger-strong',
        'danger-border',
        'shadow-raised',
        'control-lg',
        'radius-lg',
        'radius-sm',
        'radius-full',
      ],
      variantColumns: 2,
    },
  },
  args: { message: 'Brouillon enregistré', actionLabel: 'Annuler' },
  argTypes: {
    message: { description: 'Ce qui s’est passé' },
    title: { description: 'Ligne courte au-dessus du message, en demi-gras' },
    tone: {
      control: 'inline-radio',
      options: TOAST_TONES,
      description: 'Ton\u00a0: `error` pour un échec, annoncé tout de suite',
    },
    actionLabel: { description: 'Texte de l’action\u00a0; sans lui, pas d’action' },
    onAction: { description: 'Appelée quand l’utilisateur presse l’action' },
    className: { description: 'Classe ajoutée au message, pour le placer' },
  },
} satisfies Meta<typeof Toast>;

export default meta;

/** A story of the Toast component. */
type Story = StoryObj<typeof meta>;

/** An action confirmed, which the user can undo. */
export const Default: Story = {
  name: 'Principal',
};

/** A confirmation that leads to its result. */
export const WithLink: Story = {
  name: 'Avec lien',
  args: {
    message: 'Publication programmée pour le jeudi 10 décembre à 09 h 30',
    actionLabel: 'Voir',
  },
};

/** A welcome with its title, as the Invitation mockup shows it once the invitation is accepted. */
export const WithTitle: Story = {
  name: 'Avec titre',
  args: {
    title: 'Bienvenue dans Maison Lumen',
    message: 'Vous avez rejoint l’espace avec le rôle rédacteur.',
    actionLabel: undefined,
  },
};

/** A failure, announced at once, which the user can retry. */
export const Failure: Story = {
  name: 'Échec',
  args: {
    tone: 'error',
    message: 'Impossible d’enregistrer le brouillon.',
    actionLabel: 'Réessayer',
  },
};
