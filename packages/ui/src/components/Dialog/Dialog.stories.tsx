import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { TextField } from '../TextField/TextField';
import { DIALOG_SIZES } from './constants';
import { Dialog } from './Dialog';
import * as styles from './Dialog.stories.css';

/** Stories of the Dialog component, with the dialogs of the mockups. */
const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  args: { open: true, title: 'Inviter un membre' },
  argTypes: {
    size: { control: 'inline-radio', options: DIALOG_SIZES },
  },
} satisfies Meta<typeof Dialog>;

export default meta;

/** A story of the Dialog component. */
type Story = StoryObj<typeof meta>;

/** A form in a dialog, closed by its button, Escape or "Annuler", and opened again. */
export const Default: Story = {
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
      'passe pour reprendre là où vous en étiez : le texte en cours est conservé.',
    actions: (
      <>
        <Button variant="ghost">Changer de compte</Button>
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
