import type { Meta, StoryObj } from '@storybook/react-vite';

import { row } from '../../stories/backdrops.css';
import { ICON_BUTTON_VARIANTS } from './constants';
import { IconButton } from './IconButton';

/** Stories of the IconButton component, one per look and state. */
const meta = {
  title: 'Composants/Actions/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Bouton carré de 44 px qui ne contient qu’une icône, pour les barres d’outils et la fermeture des dialogues.',
      },
      mockup: 'Main.dc.html',
      usage: {
        do: [
          'Un libellé qui dit l’action : « Gras », « Fermer », « Mois suivant ».',
          'Contour pour la navigation du calendrier, simple dans une barre d’outils.',
          '`aria-disabled` et un `title` pour dire pourquoi l’action est indisponible.',
        ],
        dont: [
          'Un libellé qui décrit l’icône (« Croix ») plutôt que l’action (« Fermer »).',
          'Une action que l’icône seule n’explique pas : préférez un bouton avec libellé.',
        ],
      },
      a11y: [
        '`aria-label` tiré de `label`, obligatoire : l’icône seule ne dit rien à un lecteur d’écran.',
        'Carré de 44 px (`control-lg`), icône au trait de 24 px en `currentColor`.',
        '`disabled` retire le bouton de l’ordre de tabulation ; `aria-disabled` l’y garde et ignore ses clics.',
        'Focus visible : anneau de 2 px en accent, décalé de 2 px.',
      ],
      tokens: [
        'ink',
        'ink-soft',
        'surface',
        'surface-sunken',
        'border-strong',
        'control-lg',
        'radius-md',
        'radius-sm',
      ],
    },
  },
  args: { label: 'Fermer', icon: 'close' },
  argTypes: {
    label: { description: 'Nom accessible : l’action du bouton' },
    icon: {
      description: 'Icône dessinée dans le bouton',
      table: { type: { summary: 'IconName' } },
    },
    variant: {
      control: 'inline-radio',
      options: ICON_BUTTON_VARIANTS,
      description: 'Apparence : simple, ou contour pour la navigation du calendrier',
    },
    type: {
      description:
        'Type natif ; `button` par défaut, pour ne jamais envoyer un formulaire par erreur',
    },
    children: {
      description: 'Contenu dessiné après l’icône, comme le « B » du gras',
      table: { type: { summary: 'ReactNode' } },
    },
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
