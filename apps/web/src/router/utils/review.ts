import { POST_ID_PATTERN } from '../constants';
import type { ReviewSearch } from '../types';

/**
 * Reads the search parameters of the review page from the address: `?publication=<id>` opens the
 * Review screen of that post, and anything but the id of a post, the list of the posts to review.
 *
 * @param search Search parameters of the address, as the router parses them.
 * @returns The post, left out for the list.
 * @example parseReviewSearch({ publication: '3f0a1b2c-0010-4d5e-9f60-718293a4b5c6' })
 */
export function parseReviewSearch(search: Record<string, unknown>): ReviewSearch {
  const { publication } = search;
  const isPostId = typeof publication === 'string' && POST_ID_PATTERN.test(publication);
  return isPostId ? { publication } : {};
}
