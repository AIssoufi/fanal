import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { DIALOG_STORY_FRAME_HEIGHT } from '../../stories/constants';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { NetworkBadge } from '../NetworkBadge/NetworkBadge';
import { TextField } from '../TextField/TextField';
import { DIALOG_ICON_POSITIONS, DIALOG_SIZES } from './constants';
import { Dialog } from './Dialog';
import * as styles from './Dialog.stories.css';

/** Stories of the Dialog component, with the dialogs of the mockups. */
const meta = {
  title: 'Composants/Retours/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Fenêtre modale sur un voile\u00a0: la page derrière devient inerte, le focus reste dans la fenêtre et revient à sa place à la fermeture.',
      },
      mockup: 'DeleteDraft.dc.html',
      usage: {
        do: [
          'Un titre qui dit le sujet de la fenêtre.',
          'Les actions en bas, la plus sûre d’abord\u00a0: «\u00a0Garder le brouillon\u00a0», puis «\u00a0Supprimer\u00a0».',
          'Une alerte pour une question urgente, comme une suppression.',
        ],
        dont: [
          'Une fenêtre pour une information qui peut attendre\u00a0: préférez un message court.',
          'Une alerte qui se ferme sans réponse\u00a0: elle attend une de ses actions.',
        ],
      },
      a11y: [
        'Élément `dialog` natif ouvert en modal\u00a0: la page derrière est inerte.',
        'Nommée par son titre (`aria-labelledby`), décrite par sa description (`aria-describedby`).',
        'Le focus va au premier contrôle, ou au titre avec `focusTitle`, et revient à sa place à la fermeture.',
        'Alerte\u00a0: `role="alertdialog"`, sans fermeture par Échap par défaut.',
      ],
      tokens: [
        'surface',
        'surface-sunken',
        'ink',
        'ink-soft',
        'nav',
        'shadow-dialog',
        'radius-2xl',
      ],
      variantColumns: 1,
      story: { inline: false, height: DIALOG_STORY_FRAME_HEIGHT },
    },
  },
  args: { open: true, title: 'Inviter un membre' },
  argTypes: {
    open: {
      description:
        'Fenêtre ouverte\u00a0; l’appelant tient cet état et le remet à `false` dans `onClose`',
    },
    onClose: {
      description:
        'Appelée quand l’utilisateur demande la fermeture\u00a0: bouton, Échap, navigateur',
    },
    title: { description: 'Titre de la fenêtre, son nom accessible' },
    icon: { description: 'Marque décorative, au-dessus du titre ou à côté' },
    iconPosition: {
      control: 'inline-radio',
      options: DIALOG_ICON_POSITIONS,
      description: 'Place de la marque\u00a0: au-dessus du titre, ou à côté',
    },
    description: { description: 'Phrase sous le titre\u00a0; pour une alerte, la question posée' },
    children: { description: 'Contenu de la fenêtre, comme un formulaire' },
    actions: { description: 'Boutons du bas, le plus sûr d’abord' },
    alert: {
      description: 'Alerte (`alertdialog`) pour une question urgente, comme une suppression',
    },
    dismissible: {
      description: 'Fermeture par le bouton et par Échap\u00a0; non par défaut pour une alerte',
    },
    size: {
      control: 'inline-radio',
      options: DIALOG_SIZES,
      description: 'Largeur\u00a0: 480, 560, 640 ou 860 px',
    },
    focusTitle: {
      description:
        'Le titre prend le focus à l’ouverture, pour une fenêtre qui rapporte d’abord ce qui s’est passé',
    },
    className: { description: 'Classe ajoutée à la fenêtre' },
  },
} satisfies Meta<typeof Dialog>;

export default meta;

/** A story of the Dialog component. */
type Story = StoryObj<typeof meta>;

/** A form in a dialog, closed by its button, Escape or "Annuler", and opened again. */
export const Default: Story = {
  name: 'Principal',
  args: { description: 'Espace de travail Maison Lumen' },
  render: function DefaultStory(args) {
    const [open, setOpen] = useState(args.open);

    /** Closes the dialog. */
    function close() {
      setOpen(false);
    }

    return (
      <>
        <Button
          variant="primary"
          onClick={() => {
            setOpen(true);
          }}
        >
          Inviter un membre
        </Button>
        <Dialog
          {...args}
          open={open}
          onClose={close}
          actions={
            <>
              <Button onClick={close}>Annuler</Button>
              <Button variant="primary" onClick={close}>
                Envoyer l’invitation
              </Button>
            </>
          }
        >
          <TextField
            label="Adresse e-mail"
            type="email"
            hint="Saisissez une adresse e-mail complète, par exemple lea@maisonlumen.fr."
          />
        </Dialog>
      </>
    );
  },
};

/** An alert dialog that waits for one of its actions: no close button, Escape ignored. A mark sits
 * above its title. */
export const Alert: Story = {
  name: 'Alerte',
  args: {
    alert: true,
    size: 'sm',
    title: 'Votre session a expiré',
    icon: (
      <span className={styles.mark}>
        <Icon name="clock" />
      </span>
    ),
    description:
      'Par sécurité, Fanal vous déconnecte après une longue inactivité. Saisissez votre mot de ' +
      'passe pour reprendre là où vous en étiez\u00a0: le texte en cours est conservé.',
    actions: (
      <>
        <Button variant="secondary">Changer de compte</Button>
        <Button variant="primary">Se reconnecter</Button>
      </>
    ),
    children: (
      <div className={styles.fields}>
        <TextField label="Compte" readOnly defaultValue="camille@maisonlumen.fr" />
        <TextField label="Mot de passe" type="password" />
      </div>
    ),
  },
};

/**
 * A dialog that reports what happened before it offers anything: its title takes the focus as it
 * opens, as « La démo a été remise à zéro » of the DemoAccess mockup.
 */
export const FocusedTitle: Story = {
  name: 'Focus sur le titre',
  args: {
    alert: true,
    focusTitle: true,
    size: 'sm',
    title: 'La démo a été remise à zéro',
    icon: (
      <span className={styles.mark}>
        <Icon name="refresh" />
      </span>
    ),
    description:
      'Chaque nuit, l’espace Maison Lumen revient à son état de départ et les visiteurs sont ' +
      'déconnectés. Vos changements n’ont pas été gardés.',
    actions: (
      <>
        <Button variant="secondary">Aller à la connexion</Button>
        <Button variant="primary">Rouvrir la démo</Button>
      </>
    ),
  },
};

/** The badge of a network beside the title and the description, as in "Paramètres du compte". */
export const IconAtStart: Story = {
  name: 'Icône à côté du titre',
  args: {
    size: 'lg',
    title: 'Paramètres du compte',
    description: 'Facebook · Maison Lumen · @maisonlumen',
    icon: <NetworkBadge network="facebook" />,
    iconPosition: 'start',
    actions: (
      <>
        <Button>Fermer</Button>
        <Button variant="primary">Enregistrer</Button>
      </>
    ),
    children: <TextField label="Nom affiché dans Fanal" defaultValue="Maison Lumen" />,
  },
};
