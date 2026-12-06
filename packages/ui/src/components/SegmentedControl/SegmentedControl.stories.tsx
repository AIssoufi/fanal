import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { SegmentedControl } from './SegmentedControl';
import type { SegmentedOption } from './types';

/** Immediate publishing, the first mode of the composer mockup. */
const NOW: SegmentedOption = { value: 'now', label: 'Publier maintenant' };

/** Scheduled publishing, the second mode of the composer mockup. */
const SCHEDULE: SegmentedOption = { value: 'schedule', label: 'Programmer' };

/** Draft, the third mode of the composer mockup. */
const DRAFT: SegmentedOption = { value: 'draft', label: 'Brouillon' };

/** Publishing modes of the composer mockup. */
const MODES = [NOW, SCHEDULE, DRAFT];

/** Stories of the SegmentedControl component, with the publishing modes of the composer. */
const meta = {
  title: 'Composants/Actions/SegmentedControl',
  component: SegmentedControl,
  args: { label: 'Programmation', options: MODES, value: 'schedule' },
} satisfies Meta<typeof SegmentedControl>;

export default meta;

/** A story of the SegmentedControl component. */
type Story = StoryObj<typeof meta>;

/** One option selected; press another to choose it. */
export const Default: Story = {
  name: 'Principal',
  render: function DefaultStory(args) {
    const [value, setValue] = useState(args.value);
    return <SegmentedControl {...args} value={value} onChange={setValue} />;
  },
};

/** An option that cannot be chosen. */
export const DisabledOption: Story = {
  name: 'Option désactivée',
  args: {
    options: [NOW, { ...SCHEDULE, disabled: true }, DRAFT],
    value: 'now',
  },
};

/** The whole control disabled. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true },
};
