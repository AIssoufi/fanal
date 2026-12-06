import type { Meta, StoryObj } from '@storybook/react-vite';

import { navBackdrop } from '../../stories/backdrops.css';
import { Button } from './Button';
import { BUTTON_VARIANTS } from './constants';

/** Stories of the Button component, one per role and state. */
const meta = {
  title: 'Components/Button',
  component: Button,
  argTypes: {
    variant: { control: 'inline-radio', options: BUTTON_VARIANTS },
  },
} satisfies Meta<typeof Button>;

export default meta;

/** A story of the Button component. */
type Story = StoryObj<typeof meta>;

/** The action the screen is for, once per area. */
export const Primary: Story = {
  args: { variant: 'primary', children: 'Programmer' },
};

/** The other actions. */
export const Secondary: Story = {
  args: { children: 'Enregistrer le brouillon' },
};

/** On a phone, under 768 px, the button grows from 44 px (`control-lg`) to 48 px (`control-xl`). */
export const Phone: Story = {
  args: { variant: 'primary', children: 'Programmer' },
  globals: { viewport: { value: 'mobile2', isRotated: false } },
};

/** Only for "Nouvelle publication", above the sidebar navigation. */
export const Signal: Story = {
  args: { variant: 'signal', icon: 'plus', children: 'Nouvelle publication' },
  render: (args) => (
    <div className={navBackdrop}>
      <Button {...args} />
    </div>
  ),
};

/** Adds an item to a list. */
export const Dashed: Story = {
  args: { variant: 'dashed', icon: 'plus', children: 'Ajouter une réponse' },
};

/** A minor action in a row. */
export const Ghost: Story = {
  args: { variant: 'ghost', children: 'Retirer' },
};

/** While its action runs, the button turns grey, shows a turning mark and ignores clicks. */
export const Loading: Story = {
  args: { isLoading: true, children: 'Ouverture de la démo…' },
};

/** A disabled button is dimmed and leaves the tab order. */
export const Disabled: Story = {
  args: { disabled: true, children: 'Indisponible' },
};
