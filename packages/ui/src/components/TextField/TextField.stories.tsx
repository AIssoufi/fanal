import type { Meta, StoryObj } from '@storybook/react-vite';

import { TextField } from './TextField';

/** Stories of the TextField component, one per state. */
const meta = {
  title: 'Composants/Formulaires/TextField',
  component: TextField,
  args: { label: 'Date', type: 'date', defaultValue: '2026-12-10' },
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
