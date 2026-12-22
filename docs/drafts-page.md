# What does the page of the drafts show?

The Drafts screen (`/brouillons`) lists the posts whose status is `draft` or `changes_requested`,
a post that a review sent back to its author, tagged « Modifications demandées », through
`draftsQueryOptions` of `apps/web/src/api/posts.ts`. The loader of the route reads the first list;
a new search waits 300 ms after the last key, and keeps the current list on screen, dimmed, until
the API answers. The count of the sidebar shares the cache of that list (`useDraftCount`), so a
deletion updates both. Viewers read the drafts without the buttons that change them.

## Code

In `apps/web/src/`, and `apps/web/e2e/` for the journeys:

- **Drafts**: `features/drafts/DraftsPage/`: toolbar, card, delete dialog, `useDraftFilters`, `useDeleteDraft`
- **Texts**: `features/drafts/constants/texts.ts`, `features/calendar/constants/texts.ts`, dates and labels in `features/drafts/utils/`
- **Navigation**: `components/AppLayout/hooks/useDraftCount/`, `components/AppLayout/hooks/usePendingReviewCount/`, the entries of an admin in `components/AppLayout/Sidebar/utils.ts`
- **Journey**: `e2e/drafts.spec.ts`, on the real API: the drafts, then a draft written in the editor, refused by « Programmer » without an account
