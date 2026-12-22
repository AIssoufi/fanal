import type { Meta, StoryObj } from '@storybook/react-vite';

import { navBackdrop } from '../../stories/backdrops.css';
import { PHONE_STORY_FRAME_HEIGHT } from '../../stories/constants';
import { Button } from './Button';
import { BUTTON_VARIANTS } from './constants';

/** Stories of the Button component, one per role and state, and its page (SbButtonDocs mockup). */
const meta = {
  title: 'Composants/Actions/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Déclenche une action\u00a0: enregistrer, programmer, envoyer. Une seule action principale par écran\u00a0; les autres sont secondaires ou discrètes.',
      },
      mockup: 'Main.dc.html',
      usage: {
        do: [
          'Un verbe à l’infinitif\u00a0: «\u00a0Programmer\u00a0», «\u00a0Envoyer l’invitation\u00a0».',
          'Une seule action principale par écran.',
          '«\u00a0Chargement\u00a0» pendant l’appel, au même endroit.',
          'Danger pour confirmer une suppression dans un dialogue\u00a0; Danger contour pour l’ouvrir depuis une page.',
        ],
        dont: [
          'Un lien déguisé en bouton pour naviguer\u00a0: utilisez un lien.',
          'Deux boutons principaux côte à côte.',
          'Désactiver sans dire pourquoi\u00a0: préférez un message sous le bouton.',
        ],
      },
      a11y: [
        'Élément `button` natif\u00a0; 44 px de haut, 48 px sur téléphone.',
        'Pendant le chargement\u00a0: `aria-busy` et `aria-disabled`, le bouton garde le focus.',
        'Contraste du texte\u00a0: 6,4:1 sur l’accent, 5,5:1 en Danger, 8,6:1 en Danger contour.',
        'Focus visible\u00a0: anneau de 2 px en accent, décalé de 2 px.',
      ],
      tokens: [
        'accent',
        'on-accent',
        'border-strong',
        'danger-strong',
        'on-danger-strong',
        'danger',
        'danger-border',
        'control-lg',
        'control-xl',
        'radius-md',
      ],
    },
  },
  argTypes: {
    children: {
      description: 'Libellé du bouton',
      table: { type: { summary: 'ReactNode' } },
    },
    variant: {
      control: 'inline-radio',
      options: BUTTON_VARIANTS,
      description: 'Rôle de l’action',
    },
    icon: { description: 'Icône avant le libellé', table: { type: { summary: 'IconName' } } },
    type: {
      description:
        'Type natif\u00a0; `button` par défaut, pour ne jamais envoyer un formulaire par erreur',
    },
    isLoading: { description: 'Action en cours' },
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
  args: { children: 'Aperçu' },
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
  // On the page of the component, a frame narrower than 768 px gives the button its phone height.
  parameters: { docs: { story: { inline: false, height: PHONE_STORY_FRAME_HEIGHT } } },
};

/**
 * Only for "Nouvelle publication", above the sidebar navigation, which its story draws behind it.
 * The page of the component shows it on the page ground, as SbButtonDocs does.
 */
export const Signal: Story = {
  name: 'Signal',
  args: { variant: 'signal', icon: 'plus', children: 'Nouvelle publication' },
  render: (args, { viewMode }) => {
    const isOnDocsPage = viewMode === 'docs';
    if (isOnDocsPage) {
      return <Button {...args} />;
    }
    return (
      <div className={navBackdrop}>
        <Button {...args} />
      </div>
    );
  },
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
  args: { isLoading: true, children: 'Envoi…' },
};

/** A disabled button is dimmed and leaves the tab order. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true, children: 'Programmer' },
};
