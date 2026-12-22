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
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Pastille carrée arrondie qui identifie un réseau social par une abréviation sur sa couleur, à la place du logo officiel.',
      },
      mockup: 'Accounts.dc.html',
      usage: {
        do: [
          'Le nom du réseau écrit à côté de la pastille.',
          '`labelled` seulement quand la place manque, comme dans le calendrier.',
        ],
        dont: [
          'Le logo officiel d’un réseau.',
          'Une pastille seule, sans nom à côté ni `labelled`.',
        ],
      },
      a11y: [
        'Décorative par défaut (`aria-hidden="true"`)\u00a0: le nom du réseau est écrit à côté.',
        'Avec `labelled`\u00a0: `role="img"`, nommée par le réseau, avec une info-bulle (`title`).',
      ],
      tokens: [
        'net-facebook',
        'net-linkedin',
        'net-youtube',
        'net-tiktok',
        'net-x',
        'on-network',
        'badge-md',
        'badge-sm',
        'badge-xs',
        'radius-sm',
        'radius-xs',
      ],
      variantColumns: 3,
    },
  },
  args: { network: 'facebook' },
  argTypes: {
    network: {
      control: 'select',
      options: NETWORK_IDS,
      description: 'Réseau à montrer\u00a0; un réseau inconnu ne rend rien',
    },
    size: {
      control: 'inline-radio',
      options: NETWORK_BADGE_SIZES,
      description: 'Taille\u00a0: 32, 24 ou 18 px',
    },
    labelled: {
      description: 'Nomme le réseau sur la pastille, quand son nom ne peut pas s’écrire à côté',
    },
    className: { description: 'Classe ajoutée à la pastille, pour la placer' },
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
