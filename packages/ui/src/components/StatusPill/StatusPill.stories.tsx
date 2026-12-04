import type { Meta, StoryObj } from '@storybook/react-vite';

import { POST_STATUSES } from '../../constants/postStatuses';
import { StatusPill } from './StatusPill';

/** Stories of the StatusPill component, one per state. */
const meta = {
  title: 'Components/StatusPill',
  component: StatusPill,
  argTypes: {
    status: { control: 'inline-radio', options: POST_STATUSES },
  },
} satisfies Meta<typeof StatusPill>;

export default meta;

/** A story of the StatusPill component. */
type Story = StoryObj<typeof meta>;

/** A published post. */
export const Published: Story = {
  args: { status: 'published' },
};

/** A post waiting for its time. */
export const Scheduled: Story = {
  args: { status: 'scheduled' },
};

/** A draft, with its dashed outline. */
export const Draft: Story = {
  args: { status: 'draft' },
};

/** A post that a network refused, on the danger tint. */
export const Failed: Story = {
  args: { status: 'failed' },
};
