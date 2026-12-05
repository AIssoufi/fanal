import { useSearch } from '@tanstack/react-router';

import { parseReviewSearch } from '../../../router/utils/review';
import { PendingReviewsPage } from '../PendingReviewsPage/PendingReviewsPage';
import { ReviewPage } from '../ReviewPage/ReviewPage';

/**
 * Page of `/validation`: the Review screen of the post of `?publication=<id>`, or, without the id
 * of a post, the list of the posts to review.
 */
export function ReviewRoute() {
  // The router keeps a parameter that its validation leaves out, so the id is checked again.
  const { publication } = parseReviewSearch(useSearch({ from: '/app/validation' }));
  if (publication === undefined) {
    return <PendingReviewsPage />;
  }
  return <ReviewPage key={publication} postId={publication} />;
}
