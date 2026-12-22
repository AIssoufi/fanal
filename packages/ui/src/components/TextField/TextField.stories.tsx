import type { Meta, StoryObj } from '@storybook/react-vite';

import { PHONE_FIELD_STORY_FRAME_HEIGHT } from '../../stories/constants';
import { TextField } from './TextField';

/** Stories of the TextField component, one per state. */
const meta = {
  title: 'Composants/Formulaires/TextField',
  component: TextField,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Champ de saisie sur une ligne avec son libellé visible, pour le texte, la date et l’heure. En lecture seule, il montre une valeur qui ne change pas, comme le fuseau horaire.',
      },
      mockup: 'Main.dc.html',
      usage: {
        do: [
          'Un libellé visible au-dessus du champ.',
          'Lecture seule pour une valeur qui ne se change pas ici, comme le fuseau horaire.',
          'Une erreur qui dit quoi faire pour corriger.',
        ],
        dont: [
          'Le contour seul pour repérer le champ\u00a0: le libellé est obligatoire.',
          'Un champ désactivé pour montrer une valeur\u00a0: préférez la lecture seule.',
        ],
      },
      a11y: [
        'Libellé `label` relié au champ\u00a0; aide et erreur reliées par `aria-describedby`.',
        'En erreur\u00a0: `aria-invalid="true"` et un texte qui dit quoi corriger.',
        '44 px de haut (`control-lg`), 48 px sur téléphone.',
        'Date et heure\u00a0: un clic n’importe où dans le champ ouvre le sélecteur.',
      ],
      tokens: [
        'surface',
        'ground',
        'ink',
        'ink-soft',
        'ink-muted',
        'border-strong',
        'danger',
        'danger-strong',
        'control-lg',
        'control-xl',
        'radius-md',
      ],
      variantColumns: 3,
    },
  },
  args: { label: 'Date', type: 'date', defaultValue: '2026-12-10' },
  argTypes: {
    label: { description: 'Libellé visible, au-dessus du champ' },
    hint: {
      description:
        'Aide sous le champ, comme un compte de caractères\u00a0; remplacée par l’erreur',
    },
    error: { description: 'Erreur à corriger, écrite comme ce qu’il faut faire' },
    className: { description: 'Classe ajoutée au cadre, pour placer le champ dans son formulaire' },
    type: {
      description: 'Type natif\u00a0: `text`, `date`, `time`…',
      table: { type: { summary: 'HTMLInputTypeAttribute' }, defaultValue: { summary: "'text'" } },
    },
    readOnly: {
      description: 'Valeur montrée qui ne se change pas, comme le fuseau horaire',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
  },
} satisfies Meta<typeof TextField>;

export default meta;

/** A story of the TextField component. */
type Story = StoryObj<typeof meta>;

/** A date, as in the scheduling card. */
export const Default: Story = {
  name: 'Principal',
};

/** A time. */
export const Time: Story = {
  name: 'Heure',
  args: { label: 'Heure', type: 'time', defaultValue: '09:30' },
};

/**
 * On a phone, under 768 px: the field grows to 48 px (`control-xl`), and its text to 16 px
 * (`field-touch`), under which Safari zooms the page.
 */
export const Phone: Story = {
  name: 'Téléphone',
  args: { label: 'Adresse e-mail', type: 'email', defaultValue: 'lea@maisonlumen.fr' },
  globals: { viewport: { value: 'mobile2', isRotated: false } },
  // On the page of the component, a frame narrower than 768 px gives the field its phone height.
  parameters: { docs: { story: { inline: false, height: PHONE_FIELD_STORY_FRAME_HEIGHT } } },
};

/** A value that cannot change. */
export const ReadOnly: Story = {
  name: 'Lecture seule',
  args: { label: 'Fuseau horaire', type: 'text', readOnly: true, defaultValue: 'Europe/Paris' },
};

/** A hint under the field, as on the sign-up screen. */
export const WithHint: Story = {
  name: 'Avec aide',
  args: { label: 'Mot de passe', type: 'password', defaultValue: '', hint: '8 caractères minimum' },
};

/** An error replaces the hint and outlines the field in danger. */
export const Invalid: Story = {
  name: 'En erreur',
  args: {
    label: 'Adresse e-mail',
    type: 'email',
    defaultValue: 'camille@maisonlumen',
    error: 'Il manque la fin de l’adresse, par exemple .fr ou .com.',
  },
};

/** A disabled field is dimmed and leaves the tab order. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true },
};
