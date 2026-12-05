import type { AccountResponse, AccountSettings, Network } from '../../api/types';
import { MS_PER_DAY } from '../../constants/dates';
import { findSignatureIssue } from '../../features/accounts/utils/settings';
import { findNameIssue } from '../../features/auth/utils/rules';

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

/** Posts published this month and scheduled posts of each account, as the Accounts mockup shows. */
export const MOCK_ACCOUNT_ACTIVITY: Readonly<
  Record<Network, Pick<AccountResponse, 'published_this_month' | 'scheduled'>>
> = {
  facebook: { published_this_month: 12, scheduled: 6 },
  linkedin: { published_this_month: 9, scheduled: 5 },
  youtube: { published_this_month: 2, scheduled: 1 },
  tiktok: { published_this_month: 5, scheduled: 1 },
  x: { published_this_month: 10, scheduled: 4 },
};

/**
 * End of the token of each account of Maison Lumen, as the demo seeds it on 3 December 2026 at
 * 08:00 in Paris: the TikTok connection expires 5 days later, « Connexion expire dans 5 jours »
 * of the Accounts mockup, and the others last.
 */
export const MOCK_ACCOUNT_ENDS: Readonly<Record<Network, string | null>> = {
  facebook: null,
  linkedin: null,
  youtube: null,
  tiktok: '2026-12-08T07:00:00Z',
  x: null,
};

/** Settings of an account that never changed them. */
export const MOCK_NO_SETTINGS: Readonly<AccountSettings> = {
  slots: [],
  signature: '',
  requires_review: false,
};

/** Settings of each account of Maison Lumen: the Facebook page as the AccountSettings mockup. */
export const MOCK_ACCOUNT_SETTINGS: Readonly<Record<Network, AccountSettings>> = {
  facebook: {
    slots: ['09:30', '12:00', '18:00'],
    signature: 'Maison Lumen, atelier de luminaires · #maisonlumen',
    requires_review: true,
  },
  linkedin: MOCK_NO_SETTINGS,
  youtube: MOCK_NO_SETTINGS,
  tiktok: MOCK_NO_SETTINGS,
  x: MOCK_NO_SETTINGS,
};

/** Lifetime of a token that the Simulator grants: 60 days. */
export const MOCK_TOKEN_LIFETIME_MS = 60 * MS_PER_DAY;

/** Networks of the accounts of Maison Lumen, in the order of the design system. */
const MOCK_NETWORKS: readonly Network[] = ['facebook', 'linkedin', 'youtube', 'tiktok', 'x'];

/**
 * Social accounts of Maison Lumen in the mocks, all connected, the TikTok one until 8 December
 * 2026, as `GET /accounts` answers.
 */
export const MOCK_ACCOUNTS: readonly AccountResponse[] = MOCK_NETWORKS.map((network) => ({
  id: MOCK_SOCIAL_ACCOUNTS[network],
  network,
  ...MOCK_ACCOUNT_NAMES[network],
  status: 'connected' as const,
  expires_at: MOCK_ACCOUNT_ENDS[network],
  ...MOCK_ACCOUNT_ACTIVITY[network],
  settings: { ...MOCK_ACCOUNT_SETTINGS[network], slots: [...MOCK_ACCOUNT_SETTINGS[network].slots] },
}));

/** Path of the accounts page that the mock network sends the browser back to. */
export const MOCK_ACCOUNTS_PAGE = '/comptes';

/** Parameter of the accounts page that names the account just connected, as the API sets it. */
export const MOCK_CONNECTED_PARAMETER = 'connecte';

/** Parameter of the accounts page that names the account just reconnected, as the API sets it. */
export const MOCK_RECONNECTED_PARAMETER = 'reconnecte';

/** Handle of the LinkedIn accounts that the Simulator grants: a company page. */
export const MOCK_LINKEDIN_HANDLE = 'Page entreprise';

/** Handle of an account whose name holds no letter nor digit, as the Simulator makes it. */
export const MOCK_DEFAULT_HANDLE = '@fanal';

/** Problems that the mocks of the accounts answer. */
export const MOCK_ACCOUNT_PROBLEMS = {
  roleNotAllowed: { status: 403, code: 'role-not-allowed', title: 'Role not allowed' },
  invalidRequest: { status: 422, code: 'invalid-request', title: 'Invalid request' },
  accountNotFound: { status: 404, code: 'account-not-found', title: 'Account not found' },
} as const;

/** Rule of each text field of the body of `PATCH /accounts/{account_id}`, by its name. */
export const MOCK_ACCOUNT_TEXT_RULES: Readonly<
  Record<string, (value: string) => string | undefined>
> = {
  display_name: findNameIssue,
  signature: findSignatureIssue,
};
