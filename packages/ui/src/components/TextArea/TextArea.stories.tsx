import type { Meta, StoryObj } from '@storybook/react-vite';

import { TextArea } from './TextArea';

/** Stories of the TextArea component, one per state. */
const meta = {
  title: 'Composants/Formulaires/TextArea',
  component: TextArea,
  args: {
    label: 'Message principal',
    rows: 2,
    defaultValue: 'Comment naît une suspension en verre soufflé ?',
  },
} satisfies Meta<typeof TextArea>;

export default meta;

/** A story of the TextArea component. */
type Story = StoryObj<typeof meta>;

/** A message with its character count as hint. */
export const WithHint: Story = {
  name: 'Avec aide',
  args: { hint: '43 / 280 caractères sur X' },
};

/** Over the limit of X: the error replaces the hint and outlines the field in danger. */
export const Invalid: Story = {
  name: 'En erreur',
  args: {
    label: 'Message principal (X)',
    error: '292 / 280 : retirez 12 caractères ou découpez le texte en fil.',
  },
};

/** A disabled field is dimmed and leaves the tab order. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true },
};
