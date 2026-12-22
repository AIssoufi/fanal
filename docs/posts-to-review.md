# What does the page of the posts to review show?

`/validation` without a post lists the posts that wait for a review (`pendingPostsQueryOptions`,
`GET /posts?status=pending_review&sort=scheduled`), the soonest planned first, in a grid of cards
of 340 px at least (`PendingReviewsPage`). Each card (`PendingPostCard`) follows the « À valider »
card of the Dashboard mockup: the initials of the author, the name of the post, « Hugo Martin ·
prévue le 10 déc. sur 3 comptes » (the network of an only account: « sur YouTube »), then
« Valider » and « Relire », which both name the post to screen readers. « Valider », for an admin,
approves the post without a comment (`useReviewDecision`, shared with the Review screen): the card
goes away, a toast says « Publication validée », the focus goes back to the title, and the list
and its count read the API again; a refusal shows as on the [Review screen](post-reviews.md#review-screen). « Relire » opens the
Review screen of the post. Above the list, « 2 publications », « 1 publication » or « Aucune »;
without a post, « Tout est validé. Rien en attente. » in a dashed box.

The sidebar of an admin leads to the page with « Publications à valider », the entry of the
MobileMenu mockup, after « Brouillons », with the number of posts to review
(`usePendingReviewCount`, which shares the cache of the list). The Sidebar mockup has no such
entry; the phone menu has it too ([Navigation](navigation.md#phone-menu)), and the tablet rail as
« À valider ».
