import type { Meta, StoryObj } from '@storybook/react-vite';

import { row } from '../../stories/backdrops.css';
import { ICON_BUTTON_VARIANTS } from './constants';
import { IconButton } from './IconButton';

/** Stories of the IconButton component, one per look and state. */
const meta = {
  title: 'Composants/Actions/IconButton',
  component: IconButton,
  args: { label: 'Fermer', icon: 'close' },
  argTypes: {
    variant: { control: 'inline-radio', options: ICON_BUTTON_VARIANTS },
  },
} satisfies Meta<typeof IconButton>;

export default meta;

/** A story of the IconButton component. */
type Story = StoryObj<typeof meta>;

/** In toolbars and to close a dialog. */
export const Plain: Story = {
  name: 'Simple',
};

/** Calendar navigation. */
export const Outlined: Story = {
  name: 'Contour',
  args: { variant: 'outlined' },
  render: (args) => (
    <div className={row}>
      <IconButton {...args} label="Mois précédent" icon="chevronLeft" />
      <IconButton {...args} label="Mois suivant" icon="chevronRight" />
    </div>
  ),
};

/** The editor toolbar, where each button names its action. */
export const Toolbar: Story = {
  name: 'Barre d’outils',
  render: () => (
    <div className={row}>
      <IconButton label="Insérer un lien" icon="link" />
      <IconButton label="Ajouter une image" icon="image" />
    </div>
  ),
};

/** A disabled button is dimmed and leaves the tab order. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true },
};

/**
 * An unavailable button (`aria-disabled`) is dimmed and ignores its clicks, but stays in the tab
 * order and tells why through its `title`.
 */
export const Unavailable: Story = {
  name: 'Indisponible',
  args: {
    'aria-disabled': true,
    title: 'Les réseaux ne publient que du texte brut : la mise en forme n’est pas disponible.',
  },
};
