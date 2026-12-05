import type { Network } from '../../api/types';
import { MOCK_WORKSPACE_ID } from './constants';
import { unscheduleMockPost } from './sending';
import type { MockPostSeed, MockPostsState } from './types';
import { getCurrentMockPosts, isUnschedulableStatus } from './utils';

/** Parameters of {@link withoutMockNetwork}. */
interface WithoutMockNetworkParams {
  /** Post of the mocks. */
  post: MockPostSeed;
  /** Network of the account that leaves it. */
  network: Network;
}

/**
 * Takes the account of a network out of a post: its network and how the publishing went on it.
 *
 * @param params The post and the network.
 * @returns The post without them.
 */
function withoutMockNetwork({ post, network }: WithoutMockNetworkParams): MockPostSeed {
  const networks = post.networks.filter((kept) => kept !== network);
  if (!post.targets) {
    return { ...post, networks };
  }
  const targets = Object.fromEntries(
    Object.entries(post.targets).filter(([targetNetwork]) => targetNetwork !== network),
  );
  return { ...post, networks, targets };
}

/** Parameters of {@link removeMockAccountFromPosts}. */
export interface RemoveMockAccountFromPostsParams {
  /** State of the mocks of the posts, which the disconnection changes. */
  state: MockPostsState;
  /** Id of the workspace of the account. */
  workspaceId: string;
  /**
   * Network of the account disconnected: a workspace of the mocks has one account per network,
   * which the posts name by it.
   */
  network: Network;
  /** Time of the disconnection, in milliseconds since 1970. */
  now: number;
}

/**
 * Takes a disconnected account out of the posts of its workspace, as the API does: it leaves each
 * post where it is not published yet, and the scheduled or failed ones go back to the drafts, as
 * « Repasser en brouillon » does, their other accounts pending again. The drafts and the posts in
 * review keep their status; a post published on the account keeps it, with its statistics.
 *
 * @param params The state, the workspace, the network and the time.
 * @returns The ids of the posts changed.
 */
export function removeMockAccountFromPosts({
  state,
  workspaceId,
  network,
  now,
}: RemoveMockAccountFromPostsParams): string[] {
  if (workspaceId !== MOCK_WORKSPACE_ID) {
    return [];
  }
  const changedIds: string[] = [];
  for (const post of getCurrentMockPosts(state)) {
    const isOnAccount = post.networks.includes(network);
    const isPublishedThere = post.targets?.[network]?.status === 'published';
    if (!isOnAccount || isPublishedThere) {
      continue;
    }
    const left = withoutMockNetwork({ post, network });
    const changed = isUnschedulableStatus(post.status)
      ? unscheduleMockPost({ post: left, now })
      : left;
    state.savedPosts.set(post.id, changed);
    changedIds.push(post.id);
  }
  return changedIds;
}
