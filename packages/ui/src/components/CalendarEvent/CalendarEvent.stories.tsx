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
          'Publication dans une case du calendrier : son heure et son état, son titre, puis une pastille nommée par réseau. La forme compacte, pour la vue semaine, garde l’heure et le titre.',
      },
      mockup: 'Calendar.dc.html',
      usage: {
        do: [
          'Une heure déjà écrite dans le fuseau de l’utilisateur : « 09:30 ».',
          'La forme compacte dans les heures de la vue semaine.',
        ],
        dont: ['Un état hors du calendrier : utilisez StatusPill.'],
      },
      a11y: [
        'Pastilles des réseaux nommées (`role="img"`), faute de place pour leur nom.',
        'Forme compacte : l’état reste lu par les lecteurs d’écran, masqué à l’écran.',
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
        'radius-sm',
      ],
    },
  },
  argTypes: {
    status: {
      control: 'inline-radio',
      options: EVENT_STATUSES,
      description: 'État de la publication ; un état inconnu ne rend rien',
    },
    time: { description: 'Heure de publication, déjà écrite dans le fuseau de l’utilisateur' },
    title: { description: 'Titre de la publication' },
    networks: {
      description: 'Réseaux de la publication ; les inconnus et les doublons sont écartés',
    },
    compact: { description: 'Forme courte de la vue semaine : l’heure et le titre sur une ligne' },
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
