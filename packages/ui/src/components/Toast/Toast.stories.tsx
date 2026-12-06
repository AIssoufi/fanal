import type { Meta, StoryObj } from '@storybook/react-vite';

import { TOAST_TONES } from './constants';
import { Toast } from './Toast';

/** Stories of the Toast component, with the notifications of the SystemFeedback mockup. */
const meta = {
  title: 'Composants/Retours/Toast',
  component: Toast,
  args: { message: 'Brouillon enregistré', actionLabel: 'Annuler' },
  argTypes: {
    tone: { control: 'inline-radio', options: TOAST_TONES },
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
