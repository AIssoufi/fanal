import type { Meta, StoryObj } from '@storybook/react-vite';

import { Icon } from './Icon';
import { gallery, galleryItem } from './Icon.stories.css';
import { ICON_NAMES } from './utils';

/** Stories of the Icon component, under Foundations. */
const meta = {
  title: 'Fondations/Icônes',
  component: Icon,
  args: { name: 'plus' },
  argTypes: {
    name: { control: 'select', options: ICON_NAMES },
  },
} satisfies Meta<typeof Icon>;

export default meta;

/** A story of the Icon component. */
type Story = StoryObj<typeof meta>;

/** A decorative icon: the text or the button around it carries the meaning. */
export const Decorative: Story = {
  name: 'Décorative',
};

/** An icon that carries meaning on its own gets a label. */
export const Labelled: Story = {
  name: 'Avec libellé',
  args: { name: 'close', label: 'Fermer' },
};

/** Every icon of the design system. */
export const Gallery: Story = {
  name: 'Galerie',
  render: () => (
    <ul className={gallery}>
      {ICON_NAMES.map((name) => (
        <li key={name} className={galleryItem}>
          <Icon name={name} />
          {name}
        </li>
      ))}
    </ul>
  ),
};
