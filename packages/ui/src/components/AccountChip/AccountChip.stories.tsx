import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { NETWORK_IDS } from '../../constants/networks';
import { AccountChip } from './AccountChip';
import * as styles from './AccountChip.stories.css';

/** Stories of the AccountChip component, with the accounts of the design system preview. */
const meta = {
  title: 'Composants/Données/AccountChip',
  component: AccountChip,
  args: { name: 'Maison Lumen', network: 'facebook', handle: '@maisonlumen' },
  argTypes: {
    network: { control: 'select', options: NETWORK_IDS },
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
