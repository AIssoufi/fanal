import type { Meta, StoryObj } from '@storybook/react-vite';

import { navBackdrop } from '../../stories/backdrops.css';
import { Button } from './Button';
import { BUTTON_VARIANTS } from './constants';

/** Stories of the Button component, one per role and state. */
const meta = {
  title: 'Composants/Actions/Button',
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
  name: 'Principal',
  args: { variant: 'primary', children: 'Programmer' },
};

/** The other actions. */
export const Secondary: Story = {
  name: 'Secondaire',
  args: { children: 'Enregistrer le brouillon' },
};

/** A minor action in a row. */
export const Ghost: Story = {
  name: 'Discret',
  args: { variant: 'ghost', children: 'Retirer' },
};

/** On a phone, under 768 px, the button grows from 44 px (`control-lg`) to 48 px (`control-xl`). */
export const Phone: Story = {
  name: 'Téléphone',
  args: { variant: 'primary', children: 'Programmer' },
  globals: { viewport: { value: 'mobile2', isRotated: false } },
};

/** Only for "Nouvelle publication", above the sidebar navigation. */
export const Signal: Story = {
  name: 'Signal',
  args: { variant: 'signal', icon: 'plus', children: 'Nouvelle publication' },
  render: (args) => (
    <div className={navBackdrop}>
      <Button {...args} />
    </div>
  ),
};

/** Adds an item to a list. */
export const Dashed: Story = {
  name: 'Pointillé',
  args: { variant: 'dashed', icon: 'plus', children: 'Ajouter une réponse' },
};

/** Confirms a destructive action, at the right of the foot of a confirmation. */
export const Danger: Story = {
  name: 'Danger',
  args: { variant: 'danger', children: 'Supprimer' },
};

/** Opens a destructive action from a page, before its confirmation. */
export const DangerOutline: Story = {
  name: 'Danger contour',
  args: { variant: 'dangerOutline', children: 'Déconnecter' },
};

/** While its action runs, the button turns grey, shows a turning mark and ignores clicks. */
export const Loading: Story = {
  name: 'Chargement',
  args: { isLoading: true, children: 'Ouverture de la démo…' },
};

/** A disabled button is dimmed and leaves the tab order. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true, children: 'Indisponible' },
};
