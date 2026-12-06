import type { Meta, StoryObj } from '@storybook/react-vite';

import { LogoMark } from './LogoMark';
import { navBackdrop } from '../../stories/backdrops.css';

/** Stories of the LogoMark component, under Foundations. */
const meta = {
  title: 'Fondations/Logo',
  component: LogoMark,
  argTypes: {
    tone: { control: 'inline-radio', options: ['default', 'nav'] },
  },
} satisfies Meta<typeof LogoMark>;

export default meta;

/** A story of the LogoMark component. */
type Story = StoryObj<typeof meta>;

/** On a page: the outline follows the ink of the theme. */
export const OnPage: Story = {
  name: 'Sur la page',
};

/** In the navigation bar, always dark. */
export const OnNav: Story = {
  name: 'Sur la navigation',
  args: { tone: 'nav' },
  render: (args) => (
    <div className={navBackdrop}>
      <LogoMark {...args} />
    </div>
  ),
};

/** Unlit, on the page shown while Fanal does not answer. */
export const Unlit: Story = {
  name: 'Éteint',
  args: { lit: false },
};

/** A mark that stands alone gets a label. */
export const Labelled: Story = {
  name: 'Avec libellé',
  args: { label: 'Fanal' },
};
