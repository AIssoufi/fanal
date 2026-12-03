import type { Meta, StoryObj } from '@storybook/react-vite';

import { LogoMark } from './LogoMark';
import { navBackdrop } from '../../stories/backdrops.css';

/** Stories of the LogoMark component, under Foundations. */
const meta = {
  title: 'Foundations/LogoMark',
  component: LogoMark,
  argTypes: {
    tone: { control: 'inline-radio', options: ['default', 'nav'] },
  },
} satisfies Meta<typeof LogoMark>;

export default meta;

/** A story of the LogoMark component. */
type Story = StoryObj<typeof meta>;

/** On a page: the outline follows the ink of the theme. */
export const OnPage: Story = {};

/** In the navigation bar, always dark. */
export const OnNav: Story = {
  args: { tone: 'nav' },
  render: (args) => (
    <div className={navBackdrop}>
      <LogoMark {...args} />
    </div>
  ),
};

/** Unlit, on the page shown while Fanal does not answer. */
export const Unlit: Story = {
  args: { lit: false },
};

/** A mark that stands alone gets a label. */
export const Labelled: Story = {
  args: { label: 'Fanal' },
};
