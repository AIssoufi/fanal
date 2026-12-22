import type { Meta, StoryObj } from '@storybook/react-vite';

import { EVENT_STATUSES } from '../../constants/postStatuses';
import { CalendarEvent } from './CalendarEvent';

/** Stories of the CalendarEvent component, one per state, with the posts of the design system. */
const meta = {
  title: 'Composants/Données/CalendarEvent',
  component: CalendarEvent,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Publication dans une case du calendrier\u00a0: son heure et son état, son titre, puis une pastille nommée par réseau. La forme compacte, pour la vue semaine, garde l’heure et le titre.',
      },
      mockup: 'Calendar.dc.html',
      usage: {
        do: [
          'Une heure déjà écrite dans le fuseau de l’utilisateur\u00a0: «\u00a009:30\u00a0».',
          'La forme compacte dans les heures de la vue semaine.',
        ],
        dont: ['Un état hors du calendrier\u00a0: utilisez StatusPill.'],
      },
      a11y: [
        'Pastilles des réseaux nommées (`role="img"`), faute de place pour leur nom.',
        'Poignée décorative\u00a0: masquée aux lecteurs d’écran et sans arrêt au clavier.',
        'Forme compacte\u00a0: l’état reste lu par les lecteurs d’écran, masqué à l’écran.',
      ],
      tokens: [
        'ground',
        'surface',
        'border',
        'ink',
        'ink-muted',
        'draft-border',
        'accent-tint',
        'on-accent-tint',
        'warning-tint',
        'on-warning-tint',
        'danger-tint',
        'danger',
        'accent',
        'surface-sunken',
        'shadow-dialog',
        'motion-fast',
        'motion-ease',
        'radius-sm',
      ],
    },
  },
  argTypes: {
    status: {
      control: 'inline-radio',
      options: EVENT_STATUSES,
      description: 'État de la publication\u00a0; un état inconnu ne rend rien',
    },
    time: { description: 'Heure de publication, déjà écrite dans le fuseau de l’utilisateur' },
    title: { description: 'Titre de la publication' },
    networks: {
      description: 'Réseaux de la publication\u00a0; les inconnus et les doublons sont écartés',
    },
    compact: {
      description: 'Forme courte de la vue semaine\u00a0: l’heure et le titre sur une ligne',
    },
    movable: {
      description:
        'Publication que l’utilisateur peut glisser\u00a0: poignée au survol de la souris et au focus',
    },
    moveState: {
      control: 'inline-radio',
      options: ['lifted', 'left', 'saving', 'moved'],
      description:
        'Étape du déplacement\u00a0: tenue, place laissée, en cours d’enregistrement, tout juste déplacée',
    },
    className: { description: 'Classe ajoutée à l’évènement, pour le placer dans sa case' },
  },
} satisfies Meta<typeof CalendarEvent>;

export default meta;

/** A story of the CalendarEvent component. */
type Story = StoryObj<typeof meta>;

/** A published post. */
export const Published: Story = {
  name: 'Publiée',
  args: {
    status: 'published',
    time: '09:30',
    title: 'Coulisses de l’atelier',
    networks: ['facebook', 'linkedin'],
  },
};

/** A post waiting for its time. */
export const Scheduled: Story = {
  name: 'Programmée',
  args: {
    status: 'scheduled',
    time: '12:00',
    title: 'Portrait de verrier',
    networks: ['linkedin'],
  },
};

/** A draft, with its dashed outline. */
export const Draft: Story = {
  name: 'Brouillon',
  args: { status: 'draft', time: '17:30', title: 'Live depuis l’atelier', networks: ['tiktok'] },
};

/** A post that a network refused. */
export const Failed: Story = {
  name: 'Échec',
  args: { status: 'failed', time: '10:00', title: 'Ouverture du week-end', networks: ['x'] },
};

/** A dated post that waits for the review of an admin, on the warning tint. */
export const PendingReview: Story = {
  name: 'À valider',
  args: {
    status: 'pending_review',
    time: '09:30',
    title: 'Nouvelles suspensions',
    networks: ['facebook', 'linkedin', 'x'],
  },
};

/** The short form of the week, from the CalendarWeek mockup, in a slot of an hour. */
export const Compact: Story = {
  name: 'Compact',
  args: {
    status: 'scheduled',
    time: '12:00',
    title: 'Portrait de verrier',
    networks: ['linkedin'],
    compact: true,
  },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', width: '120px', height: '52px' }}>
        <Story />
      </div>
    ),
  ],
};

/** Post of the steps of a move, from the `event-states` board of 22 December 2026. */
const MOVED_POST = {
  status: 'scheduled',
  time: '09:30',
  title: 'Nouvelles suspensions',
  networks: ['facebook', 'linkedin', 'x'],
} satisfies Story['args'];

/** A post that the user may drag: point at it, or give the focus to its link, to see its grip. */
export const Movable: Story = {
  name: 'Déplaçable',
  args: { ...MOVED_POST, movable: true },
  decorators: [
    (Story) => (
      <a
        href="#deplacable"
        style={{ display: 'inline-flex', color: 'inherit', textDecoration: 'none' }}
      >
        <Story />
      </a>
    ),
  ],
};

/** A post held under the pointer. */
export const Lifted: Story = {
  name: 'Tenue',
  args: { ...MOVED_POST, moveState: 'lifted' },
};

/** The place that a held post leaves. */
export const Left: Story = {
  name: 'Place laissée',
  args: { ...MOVED_POST, moveState: 'left' },
};

/** A post at its new place, while its date is being saved. */
export const Saving: Story = {
  name: 'En cours d’enregistrement',
  args: { ...MOVED_POST, moveState: 'saving' },
};

/** A post just moved, for as long as its toast offers « Annuler ». */
export const Moved: Story = {
  name: 'Tout juste déplacée',
  args: { ...MOVED_POST, movable: true, moveState: 'moved' },
};
