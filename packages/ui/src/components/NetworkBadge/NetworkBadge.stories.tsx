import type { Meta, StoryObj } from '@storybook/react-vite';

import { NETWORK_IDS, NETWORKS } from '../../constants/networks';
import { row } from '../../stories/backdrops.css';
import { NETWORK_BADGE_SIZES } from './constants';
import { NetworkBadge } from './NetworkBadge';
import * as styles from './NetworkBadge.stories.css';

/** Stories of the NetworkBadge component, one per network and size. */
const meta = {
  title: 'Composants/Données/NetworkBadge',
  component: NetworkBadge,
  args: { network: 'facebook' },
  argTypes: {
    network: { control: 'select', options: NETWORK_IDS },
    size: { control: 'inline-radio', options: NETWORK_BADGE_SIZES },
  },
} satisfies Meta<typeof NetworkBadge>;

export default meta;

/** A story of the NetworkBadge component. */
type Story = StoryObj<typeof meta>;

/** Each network, its name written next to the decorative badge. */
export const Networks: Story = {
  name: 'Réseaux',
  render: (args) => (
    <ul className={styles.list}>
      {NETWORK_IDS.map((network) => (
        <li key={network} className={styles.item}>
          <NetworkBadge {...args} network={network} />
          {NETWORKS[network].name}
        </li>
      ))}
    </ul>
  ),
};

/** The three sizes: 32, 24 and 18 px. */
export const Sizes: Story = {
  name: 'Tailles',
  render: (args) => (
    <div className={row}>
      {NETWORK_BADGE_SIZES.map((size) => (
        <NetworkBadge key={size} {...args} size={size} labelled />
      ))}
    </div>
  ),
};

/** No room for the name, as in the calendar: the badge names the network itself. */
export const Labelled: Story = {
  name: 'Avec libellé',
  args: { network: 'linkedin', size: 'xs', labelled: true },
};
