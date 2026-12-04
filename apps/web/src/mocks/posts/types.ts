import type { Network, PostStatus } from '../../api/types';

/** Post of the mocks, from which each request builds the answer of the API. */
export interface MockPostSeed {
  /** Id of the post. */
  id: string;
  /** Title of the post, or `null` without one. */
  title: string | null;
  /** Text of the post, or of the first message of a thread. */
  body: string;
  /** Next messages of the thread, in their order. */
  thread: readonly string[];
  /** Status of the post. */
  status: PostStatus;
  /** Networks of the accounts of the post, in the order of the design system. */
  networks: readonly Network[];
  /** Member who wrote the post. */
  author: { readonly id: string; readonly name: string };
  /** Planned date, in UTC, or `null` for a post without a date. */
  scheduledAt: string | null;
  /** Time since its last change when a request reads it, in milliseconds. */
  changedAgoMs: number;
}

/** State of the mocks of the `/posts` routes: the posts that a test or a user deleted. */
export interface MockPostsState {
  /** Ids of the deleted posts, which the mocks no longer answer. */
  deletedIds: Set<string>;
}
