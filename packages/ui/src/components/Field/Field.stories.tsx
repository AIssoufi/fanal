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
  args: { label: 'Fuseau horaire' },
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
