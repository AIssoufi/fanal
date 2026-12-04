import type { AccountResponse, Network } from '../../api/types';

/** Ids of the social accounts of Maison Lumen in the mocks, one per network. */
export const MOCK_SOCIAL_ACCOUNTS: Readonly<Record<Network, string>> = {
  facebook: '7a1b2c3d-0001-4e5f-8a6b-1c2d3e4f5a60',
  linkedin: '7a1b2c3d-0002-4e5f-8a6b-1c2d3e4f5a60',
  youtube: '7a1b2c3d-0003-4e5f-8a6b-1c2d3e4f5a60',
  tiktok: '7a1b2c3d-0004-4e5f-8a6b-1c2d3e4f5a60',
  x: '7a1b2c3d-0005-4e5f-8a6b-1c2d3e4f5a60',
};

/** Name and handle of each social account of Maison Lumen, as the Main mockup shows them. */
export const MOCK_ACCOUNT_NAMES: Readonly<
  Record<Network, Pick<AccountResponse, 'display_name' | 'handle'>>
> = {
  facebook: { display_name: 'Maison Lumen', handle: '@maisonlumen' },
  linkedin: { display_name: 'Maison Lumen', handle: 'Page entreprise' },
  youtube: { display_name: 'Lumen Atelier', handle: '@lumenatelier' },
  tiktok: { display_name: 'lumen.atelier', handle: '@lumen.atelier' },
  x: { display_name: 'Maison Lumen', handle: '@maisonlumen' },
};

/** Networks of the accounts of Maison Lumen, in the order of the design system. */
const MOCK_NETWORKS: readonly Network[] = ['facebook', 'linkedin', 'youtube', 'tiktok', 'x'];

/** Social accounts of Maison Lumen in the mocks, all connected, as `GET /accounts` answers. */
export const MOCK_ACCOUNTS: readonly AccountResponse[] = MOCK_NETWORKS.map((network) => ({
  id: MOCK_SOCIAL_ACCOUNTS[network],
  network,
  ...MOCK_ACCOUNT_NAMES[network],
  status: 'connected' as const,
}));
