import type { Meta, StoryObj } from '@storybook/react-vite';

import { TextArea } from './TextArea';

/** Stories of the TextArea component, one per state. */
const meta = {
  title: 'Composants/Formulaires/TextArea',
  component: TextArea,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Zone de texte sur plusieurs lignes avec son libellé visible, la variante longue de TextField. L’utilisateur peut l’agrandir.',
      },
      mockup: 'Thread.dc.html',
      usage: {
        do: [
          'Un libellé visible au-dessus de la zone.',
          'Le compte des caractères dans l’aide\u00a0: «\u00a043 / 280 caractères sur X\u00a0».',
        ],
        dont: [
          'Une zone de texte pour une valeur d’une ligne\u00a0: préférez TextField.',
          'Le contour seul pour repérer la zone\u00a0: le libellé est obligatoire.',
        ],
      },
      a11y: [
        'Libellé `label` relié à la zone\u00a0; aide et erreur reliées par `aria-describedby`.',
        'En erreur\u00a0: `aria-invalid="true"` et un texte qui dit quoi corriger.',
        'Agrandissable en hauteur.',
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
        'radius-md',
      ],
      variantColumns: 2,
    },
  },
  args: {
    label: 'Message principal',
    rows: 2,
    defaultValue: 'Comment naît une suspension en verre soufflé\u00a0?',
  },
  argTypes: {
    label: { description: 'Libellé visible, au-dessus de la zone' },
    hint: {
      description: 'Aide sous la zone, comme un compte de caractères\u00a0; remplacée par l’erreur',
    },
    error: { description: 'Erreur à corriger, écrite comme ce qu’il faut faire' },
    className: { description: 'Classe ajoutée au cadre, pour placer la zone dans son formulaire' },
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
    error: '292 / 280\u00a0: retirez 12 caractères ou découpez le texte en fil.',
  },
};

/** A disabled field is dimmed and leaves the tab order. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true },
};
