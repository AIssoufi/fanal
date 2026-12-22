import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { SegmentedControl } from './SegmentedControl';
import type { SegmentedOption } from './types';

/** Immediate publishing, the first mode of the composer mockup. */
const NOW: SegmentedOption = { value: 'now', label: 'Publier maintenant' };

/** Scheduled publishing, the second mode of the composer mockup. */
const SCHEDULE: SegmentedOption = { value: 'schedule', label: 'Programmer' };

/** Draft, the third mode of the composer mockup. */
const DRAFT: SegmentedOption = { value: 'draft', label: 'Brouillon' };

/** Publishing modes of the composer mockup. */
const MODES = [NOW, SCHEDULE, DRAFT];

/** Stories of the SegmentedControl component, with the publishing modes of the composer. */
const meta = {
  title: 'Composants/Actions/SegmentedControl',
  component: SegmentedControl,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Choix exclusif entre deux à quatre options courtes, côte à côte sur un rail\u00a0: mode de publication, vue du calendrier.',
      },
      mockup: 'Main.dc.html',
      usage: {
        do: [
          'Deux à quatre options courtes\u00a0: «\u00a0Publier maintenant\u00a0», «\u00a0Programmer\u00a0», «\u00a0Brouillon\u00a0».',
          'Un titre visible relié par `aria-labelledby`, sinon un `label`.',
        ],
        dont: [
          'Plus de quatre options\u00a0: préférez un menu.',
          'Plusieurs options actives à la fois\u00a0: les filtres réseau suivent un autre modèle.',
        ],
      },
      a11y: [
        'Groupe (`role="group"`) nommé par `aria-labelledby` ou `label`.',
        'Chaque option est un `button` avec `aria-pressed`\u00a0; une seule est à `true`.',
        'Options de 40 px de haut (`control-md`), 48 px avec le rail qui les entoure.',
        'Focus visible\u00a0: anneau de 2 px en accent, décalé de 2 px.',
      ],
      tokens: [
        'surface-sunken',
        'surface',
        'ink',
        'ink-soft',
        'shadow-raised',
        'control-md',
        'control-lg',
        'radius-lg',
        'radius-sm',
      ],
      variantColumns: 2,
    },
  },
  args: { label: 'Programmation', options: MODES, value: 'schedule' },
  argTypes: {
    label: { description: 'Nom accessible du groupe, sans titre visible' },
    'aria-labelledby': { description: 'Id du titre visible qui nomme le groupe' },
    options: {
      description:
        'Deux à quatre options courtes\u00a0; les options inutilisables ou répétées sont écartées',
      table: { type: { summary: 'SegmentedOption[]' } },
    },
    value: { description: 'Valeur de l’option choisie' },
    onChange: {
      description: 'Appelée avec la valeur de l’option pressée, si elle n’est pas déjà choisie',
    },
    disabled: { description: 'Désactive toutes les options' },
    className: { description: 'Classe ajoutée au rail, pour le placer' },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;

/** A story of the SegmentedControl component. */
type Story = StoryObj<typeof meta>;

/** One option selected; press another to choose it. */
export const Default: Story = {
  name: 'Principal',
  render: function DefaultStory(args) {
    const [value, setValue] = useState(args.value);
    return <SegmentedControl {...args} value={value} onChange={setValue} />;
  },
};

/** An option that cannot be chosen. */
export const DisabledOption: Story = {
  name: 'Option désactivée',
  args: {
    options: [NOW, { ...SCHEDULE, disabled: true }, DRAFT],
    value: 'now',
  },
};

/** The whole control disabled. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true },
};
