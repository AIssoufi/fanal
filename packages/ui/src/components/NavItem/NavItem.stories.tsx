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
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Lien de la barre latérale, avec un point signal sur la page courante et un compteur facultatif à droite.',
      },
      mockup: 'Sidebar.dc.html',
      usage: {
        do: [
          '`aria-current="page"` sur l’élément de la page courante.',
          'Un compteur pour le nombre d’éléments derrière le lien\u00a0: brouillons, comptes.',
        ],
        dont: ['Un élément de navigation pour une action\u00a0: utilisez un bouton.'],
      },
      a11y: [
        'Lien `a` natif\u00a0; la page courante porte `aria-current="page"`.',
        '44 px de haut (`control-lg`).',
        'Focus visible\u00a0: anneau de 2 px en accent, décalé de 2 px.',
      ],
      tokens: [
        'on-nav',
        'on-nav-muted',
        'nav-active',
        'signal',
        'control-lg',
        'radius-md',
        'radius-full',
      ],
      variantColumns: 2,
    },
  },
  args: { href: '#', children: 'Tableau de bord' },
  argTypes: {
    children: { description: 'Libellé du lien', table: { type: { summary: 'ReactNode' } } },
    current: { description: 'Page courante (`aria-current="page"`)' },
    count: { description: 'Nombre d’éléments derrière le lien, comme les brouillons' },
  },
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
