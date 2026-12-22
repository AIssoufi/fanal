import type { Meta, StoryObj } from '@storybook/react-vite';

import { PILL_STATUSES } from '../../constants/postStatuses';
import { StatusPill } from './StatusPill';

/** Stories of the StatusPill component, one per state. */
const meta = {
  title: 'Composants/Données/StatusPill',
  component: StatusPill,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Étiquette courte qui écrit l’état d’une publication en toutes lettres, renforcé par sa couleur et, pour un brouillon, par un contour pointillé.',
      },
      mockup: 'Drafts.dc.html',
      usage: {
        do: [
          'L’état écrit en toutes lettres\u00a0: «\u00a0Programmée\u00a0», «\u00a0À valider\u00a0».',
          'Dans les listes de publications, à côté de leur titre.',
        ],
        dont: [
          'La couleur seule pour dire l’état.',
          'Une étiquette dans une case du calendrier\u00a0: utilisez CalendarEvent.',
        ],
      },
      a11y: ['L’état est écrit\u00a0: la couleur et le pointillé ne sont pas les seuls repères.'],
      tokens: [
        'ground',
        'surface',
        'ink-soft',
        'ink-muted',
        'border',
        'draft-border',
        'accent-tint',
        'on-accent-tint',
        'warning-tint',
        'on-warning-tint',
        'danger-tint',
        'danger',
        'radius-full',
      ],
    },
  },
  argTypes: {
    status: {
      control: 'inline-radio',
      options: PILL_STATUSES,
      description: 'État de la publication',
    },
    className: { description: 'Classe ajoutée à l’étiquette, pour la placer' },
  },
} satisfies Meta<typeof StatusPill>;

export default meta;

/** A story of the StatusPill component. */
type Story = StoryObj<typeof meta>;

/** A published post. */
export const Published: Story = {
  name: 'Publiée',
  args: { status: 'published' },
};

/** A post waiting for its time. */
export const Scheduled: Story = {
  name: 'Programmée',
  args: { status: 'scheduled' },
};

/** A draft, with its dashed outline. */
export const Draft: Story = {
  name: 'Brouillon',
  args: { status: 'draft' },
};

/** A post that a network refused, on the danger tint. */
export const Failed: Story = {
  name: 'Échec',
  args: { status: 'failed' },
};

/** A post that waits for the review of an admin, on the warning tint. */
export const PendingReview: Story = {
  name: 'À valider',
  args: { status: 'pending_review' },
};

/** A post that an admin sent back with a comment, dashed as the draft it is again. */
export const ChangesRequested: Story = {
  name: 'Modifications demandées',
  args: { status: 'changes_requested' },
};
