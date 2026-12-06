import type { Meta, StoryObj } from '@storybook/react-vite';

import { EVENT_STATUSES } from '../../constants/postStatuses';
import { CalendarEvent } from './CalendarEvent';

/** Stories of the CalendarEvent component, one per state, with the posts of the design system. */
const meta = {
  title: 'Components/CalendarEvent',
  component: CalendarEvent,
  argTypes: {
    status: { control: 'inline-radio', options: EVENT_STATUSES },
  },
} satisfies Meta<typeof CalendarEvent>;

export default meta;

/** A story of the CalendarEvent component. */
type Story = StoryObj<typeof meta>;

/** A published post. */
export const Published: Story = {
  args: {
    status: 'published',
    time: '09:30',
    title: 'Coulisses de l’atelier',
    networks: ['facebook', 'linkedin'],
  },
};

/** A post waiting for its time. */
export const Scheduled: Story = {
  args: {
    status: 'scheduled',
    time: '12:00',
    title: 'Portrait de verrier',
    networks: ['linkedin'],
  },
};

/** A draft, with its dashed outline. */
export const Draft: Story = {
  args: { status: 'draft', time: '17:30', title: 'Live depuis l’atelier', networks: ['tiktok'] },
};

/** A post that a network refused. */
export const Failed: Story = {
  args: { status: 'failed', time: '10:00', title: 'Ouverture du week-end', networks: ['x'] },
};

/** A dated post that waits for the review of an admin, on the warning tint. */
export const PendingReview: Story = {
  args: {
    status: 'pending_review',
    time: '09:30',
    title: 'Nouvelles suspensions',
    networks: ['facebook', 'linkedin', 'x'],
  },
};

/** The short form of the week, from the CalendarWeek mockup, in a slot of an hour. */
export const Compact: Story = {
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
