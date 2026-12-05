import { useSearch } from '@tanstack/react-router';

import { PlaceholderPage } from '../../../components/PlaceholderPage/PlaceholderPage';
import { PAGES } from '../../../router/constants';
import { parseReviewSearch } from '../../../router/utils/review';
import { ReviewPage } from '../ReviewPage/ReviewPage';

/**
 * Page of `/validation`: the Review screen of the post of `?publication=<id>`, or, without the id
 * of a post, the list of the posts to review, a placeholder until T16d builds it.
 */
export function ReviewRoute() {
  // The router keeps a parameter that its validation leaves out, so the id is checked again.
  const { publication } = parseReviewSearch(useSearch({ from: '/app/validation' }));
  if (publication === undefined) {
    return <PlaceholderPage {...PAGES.review} />;
  }
  return <ReviewPage key={publication} postId={publication} />;
}
