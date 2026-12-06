import type { Meta, StoryObj } from '@storybook/react-vite';

import { navColumn } from '../../stories/backdrops.css';
import { joinClassNames } from '../../utils/classNames';
import { buttonRecipe, icon as buttonIcon } from '../Button/Button.css';
import { Icon } from '../Icon/Icon';
import { NavItem } from './NavItem';
import * as styles from './NavItem.stories.css';

/** Stories of the NavItem component, in the dark sidebar it belongs to. */
const meta = {
  title: 'Composants/Navigation/NavItem',
  component: NavItem,
  args: { href: '#', children: 'Tableau de bord' },
  decorators: [
    (Story) => (
      <nav className={navColumn} aria-label="Navigation principale">
        <Story />
      </nav>
    ),
  ],
} satisfies Meta<typeof NavItem>;

export default meta;

/** A story of the NavItem component. */
type Story = StoryObj<typeof meta>;

/** A link to another page. */
export const Default: Story = {
  name: 'Principal',
};

/** The current page, with its signal dot. */
export const Current: Story = {
  name: 'Page courante',
  args: { current: true, children: 'Calendrier' },
};

/** With the number of items behind it. */
export const WithCount: Story = {
  name: 'Avec compteur',
  args: { count: 4, children: 'Brouillons' },
};

/** The sidebar of the design system, under its "Nouvelle publication" link styled as a button. */
export const Sidebar: Story = {
  name: 'Barre latérale',
  render: () => (
    <>
      <a href="#" className={joinClassNames([buttonRecipe({ variant: 'signal' }), styles.newPost])}>
        <Icon name="plus" className={buttonIcon} />
        Nouvelle publication
      </a>
      <NavItem href="#">Tableau de bord</NavItem>
      <NavItem href="#" current>
        Calendrier
      </NavItem>
      <NavItem href="#" count={4}>
        Brouillons
      </NavItem>
      <NavItem href="#" count={5}>
        Comptes
      </NavItem>
      <NavItem href="#">Statistiques</NavItem>
    </>
  ),
};
