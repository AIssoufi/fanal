# What does the page of the drafts show?

The Drafts screen (`/brouillons`) lists the posts whose status is `draft` or `changes_requested`,
a post that a review sent back to its author, tagged « Modifications demandées », through
`draftsQueryOptions` of `apps/web/src/api/posts.ts`. The loader of the route reads the first list;
a new search waits 300 ms after the last key, and keeps the current list on screen, dimmed, until
the API answers. The count of the sidebar shares the cache of that list (`useDraftCount`), so a
deletion updates both. Viewers read the drafts without the buttons that change them.
