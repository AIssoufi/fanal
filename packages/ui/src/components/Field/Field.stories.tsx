import type { Meta, StoryObj } from '@storybook/react-vite';

import { Field } from './Field';
import { control } from './Field.css';

/** Choices of the « Fuseau horaire » menu of the Profile mockup. */
const TIME_ZONE_CHOICES = [
  'Europe/Paris (UTC+1)',
  'Indian/Comoro (UTC+3)',
  'America/Montreal (UTC−5)',
] as const;

/**
 * Stories of the Field component: the frame of a control that the kit does not offer, here the
 * native « Fuseau horaire » menu of the Profile mockup. The label and the hint come from the
 * controls of the story.
 */
const meta = {
  title: 'Composants/Formulaires/Field',
  component: Field,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Cadre d’un champ de formulaire\u00a0: le libellé au-dessus, le contrôle, puis l’aide ou l’erreur en dessous. Pour un contrôle que le kit n’offre pas, comme un menu.',
      },
      mockup: 'Profile.dc.html',
      usage: {
        do: [
          'Un libellé visible pour chaque champ.',
          'Une erreur qui dit quoi faire pour corriger.',
          'TextField ou TextArea pour la saisie de texte\u00a0; Field pour les autres contrôles.',
        ],
        dont: [
          'Un texte indicatif dans le contrôle à la place du libellé.',
          'La couleur seule pour signaler une erreur.',
        ],
      },
      a11y: [
        'Libellé `label` relié au contrôle par son `id`, généré s’il manque.',
        'Aide ou erreur reliée au contrôle par `aria-describedby`\u00a0; en erreur, `aria-invalid="true"`.',
        'Contrôle de 44 px de haut (`control-lg`), 48 px sur téléphone.',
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
      variantColumns: 2,
    },
  },
  args: { label: 'Fuseau horaire' },
  argTypes: {
    label: { description: 'Libellé visible, au-dessus du contrôle' },
    hint: { description: 'Aide sous le contrôle, remplacée par l’erreur' },
    error: { description: 'Erreur à corriger, écrite comme ce qu’il faut faire' },
    id: { description: 'Id du contrôle\u00a0; généré s’il manque' },
    className: { description: 'Classe ajoutée au cadre, pour placer le champ dans son formulaire' },
    children: {
      description: 'Rend le contrôle, avec les attributs qui le relient au libellé et à l’aide',
      table: { type: { summary: '(controlProps) => ReactNode' } },
    },
  },
  render: (args) => (
    <Field {...args}>
      {(controlProps) => (
        <select {...controlProps} className={control} defaultValue={TIME_ZONE_CHOICES[0]}>
          {TIME_ZONE_CHOICES.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </select>
      )}
    </Field>
  ),
} satisfies Meta<typeof Field>;

export default meta;

/** A story of the Field component. */
type Story = StoryObj<typeof meta>;

/** A native menu in the frame of a field, as on the Profile screen. */
export const Default: Story = {
  name: 'Principal',
};
