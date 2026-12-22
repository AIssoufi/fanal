import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { NETWORK_IDS } from '../../constants/networks';
import { AccountChip } from './AccountChip';
import * as styles from './AccountChip.stories.css';

/** Stories of the AccountChip component, with the accounts of the design system preview. */
const meta = {
  title: 'Composants/Données/AccountChip',
  component: AccountChip,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Puce sélectionnable d’un compte social\u00a0: la pastille du réseau, le nom du compte, puis le réseau et le pseudo.',
      },
      mockup: 'Main.dc.html',
      usage: {
        do: [
          'Plusieurs puces dans une grille de colonnes d’au moins 190 px.',
          'L’état choisi tenu par l’appelant, avec `onSelectedChange`.',
        ],
        dont: ['Un choix unique entre deux à quatre options\u00a0: utilisez SegmentedControl.'],
      },
      a11y: [
        '`button` avec `aria-pressed`\u00a0: choisie ou non.',
        'Choisie\u00a0: contour accent et coche, en plus de l’état annoncé.',
        'La pastille du réseau est décorative\u00a0: le réseau est écrit dans la puce.',
        'Focus visible\u00a0: anneau de 2 px en accent, décalé de 2 px.',
      ],
      tokens: ['surface', 'surface-muted', 'border', 'ink', 'ink-muted', 'accent', 'radius-lg'],
      variantColumns: 2,
    },
  },
  args: { name: 'Maison Lumen', network: 'facebook', handle: '@maisonlumen' },
  argTypes: {
    name: { description: 'Nom du compte' },
    network: {
      control: 'select',
      options: NETWORK_IDS,
      description: 'Réseau du compte\u00a0; un réseau inconnu ne rend rien',
    },
    handle: { description: 'Pseudo du compte' },
    selected: { description: 'Compte choisi, avec un contour accent et une coche' },
    onSelectedChange: { description: 'Appelée avec le nouvel état quand la puce est pressée' },
  },
} satisfies Meta<typeof AccountChip>;

export default meta;

/** A story of the AccountChip component. */
type Story = StoryObj<typeof meta>;

/** An account that is not selected. */
export const Unselected: Story = {
  name: 'Non choisi',
};

/** A selected account, with its accent outline and its check mark. */
export const Selected: Story = {
  name: 'Choisi',
  args: { selected: true },
};

/** An account that cannot be chosen. */
export const Disabled: Story = {
  name: 'Désactivé',
  args: { disabled: true },
};

/** The accounts of the composer, in their grid; press them to toggle them. */
export const Grid: Story = {
  name: 'Grille',
  render: function GridStory() {
    const [selected, setSelected] = useState(['facebook', 'x']);

    /** Adds or removes an account from the selection. */
    function toggle({ id, isSelected }: { id: string; isSelected: boolean }) {
      setSelected((current) =>
        isSelected ? [...current, id] : current.filter((selectedId) => selectedId !== id),
      );
    }

    return (
      <div className={styles.grid}>
        <AccountChip
          name="Maison Lumen"
          network="facebook"
          handle="@maisonlumen"
          selected={selected.includes('facebook')}
          onSelectedChange={(isSelected) => {
            toggle({ id: 'facebook', isSelected });
          }}
        />
        <AccountChip
          name="Lumen Atelier"
          network="youtube"
          handle="@lumenatelier"
          selected={selected.includes('youtube')}
          onSelectedChange={(isSelected) => {
            toggle({ id: 'youtube', isSelected });
          }}
        />
        <AccountChip
          name="Maison Lumen"
          network="x"
          handle="@maisonlumen"
          selected={selected.includes('x')}
          onSelectedChange={(isSelected) => {
            toggle({ id: 'x', isSelected });
          }}
        />
      </div>
    );
  },
};
