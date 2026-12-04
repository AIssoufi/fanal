import type { Network, PostStatus } from '../../api/types';
import { MS_PER_DAY, MS_PER_HOUR } from '../../constants/dates';
import { DEMO_ACCOUNT } from '../auth/constants';
import type { MockPostSeed } from './types';

/** Hugo Martin, editor of Maison Lumen, author of two drafts of the Drafts mockup. */
export const HUGO = { id: '2c4e6a8b-0d1f-4a3c-9e5b-7d9f1b3d5f70', name: 'Hugo Martin' } as const;

/** Workspace of the account of the mocks, Maison Lumen: the only one that holds posts. */
export const MOCK_WORKSPACE_ID = DEMO_ACCOUNT.workspace.id;

/** Camille Roux, the account of the mocks, author of the two other drafts. */
export const CAMILLE = { id: DEMO_ACCOUNT.id, name: DEMO_ACCOUNT.name } as const;

/** Social accounts of Maison Lumen in the mocks, one per network, with their ids. */
export const MOCK_SOCIAL_ACCOUNTS: Readonly<Record<Network, string>> = {
  facebook: '7a1b2c3d-0001-4e5f-8a6b-1c2d3e4f5a60',
  linkedin: '7a1b2c3d-0002-4e5f-8a6b-1c2d3e4f5a60',
  youtube: '7a1b2c3d-0003-4e5f-8a6b-1c2d3e4f5a60',
  tiktok: '7a1b2c3d-0004-4e5f-8a6b-1c2d3e4f5a60',
  x: '7a1b2c3d-0005-4e5f-8a6b-1c2d3e4f5a60',
};

/** Name and handle of every social account of Maison Lumen in the mocks. */
export const MOCK_ACCOUNT_NAMES = { display_name: 'Maison Lumen', handle: '@maisonlumen' } as const;

/** Statuses that a post may still be deleted in, as `EDITABLE_STATUSES` of the API. */
export const EDITABLE_STATUSES: readonly PostStatus[] = ['draft', 'changes_requested'];

/**
 * Posts of Maison Lumen in the mocks: the four drafts of the Drafts mockup, with their planned
 * dates of December 2026, and a scheduled post that the list of the drafts leaves out. Their
 * changes are dated from the time of the request, as the mockup tells them.
 */
export const MOCK_POST_SEEDS: readonly MockPostSeed[] = [
  {
    id: '3f0a1b2c-0001-4d5e-9f60-718293a4b5c6',
    title: 'Fil : 5 étapes du verre soufflé',
    body: 'Comment naît une suspension en verre soufflé ? Les 5 étapes, de la canne à souffler jusqu’au luminaire allumé.',
    thread: [
      'Le verrier cueille le verre en fusion à 1 100 °C, puis le souffle et le tourne pour lui donner sa forme. Chaque pièce est unique.',
      'Après une nuit de refroidissement lent, on monte la douille et le câble textile. Résultat jeudi en boutique.',
    ],
    status: 'draft',
    networks: ['x'],
    author: CAMILLE,
    scheduledAt: '2026-12-08T08:00:00Z',
    changedAgoMs: 2 * MS_PER_HOUR,
  },
  {
    id: '3f0a1b2c-0002-4d5e-9f60-718293a4b5c6',
    title: 'Live depuis l’atelier',
    body: 'Rendez-vous jeudi 17 décembre à 17 h 30 pour suivre en direct la fabrication d’une suspension Opaline.',
    thread: [],
    status: 'draft',
    networks: ['youtube', 'tiktok'],
    author: HUGO,
    scheduledAt: '2026-12-17T16:30:00Z',
    changedAgoMs: MS_PER_DAY,
  },
  {
    id: '3f0a1b2c-0003-4d5e-9f60-718293a4b5c6',
    title: 'Témoignage client : la suspension Opaline',
    body: 'Claire nous raconte comment la suspension Opaline a transformé sa cuisine. [CITATION À CONFIRMER AVEC LA CLIENTE]',
    thread: [],
    status: 'draft',
    networks: ['linkedin'],
    author: CAMILLE,
    scheduledAt: null,
    changedAgoMs: 3 * MS_PER_DAY,
  },
  {
    id: '3f0a1b2c-0004-4d5e-9f60-718293a4b5c6',
    title: 'Bonne année 2027',
    body: 'Merci d’avoir allumé nos lampes cette année. L’atelier rouvre le 4 janvier.',
    thread: [],
    status: 'draft',
    networks: ['facebook', 'linkedin', 'tiktok', 'x'],
    author: HUGO,
    scheduledAt: '2026-12-31T15:00:00Z',
    changedAgoMs: 5 * MS_PER_DAY,
  },
  {
    id: '3f0a1b2c-0005-4d5e-9f60-718293a4b5c6',
    title: 'Ouverture du week-end',
    body: 'L’atelier est ouvert ce samedi de 10 h à 18 h. Venez voir les nouvelles teintes.',
    thread: [],
    status: 'scheduled',
    networks: ['facebook', 'x'],
    author: HUGO,
    scheduledAt: '2026-12-05T09:00:00Z',
    changedAgoMs: 6 * MS_PER_DAY,
  },
];

/** Problems that the `/posts` routes answer, with their status and title, as the API. */
export const MOCK_POST_PROBLEMS = {
  postNotFound: { status: 404, code: 'post-not-found', title: 'Post not found' },
  postNotEditable: { status: 409, code: 'post-not-editable', title: 'Post no longer editable' },
  roleNotAllowed: { status: 403, code: 'role-not-allowed', title: 'Role not allowed' },
} as const;
