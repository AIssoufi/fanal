import type { Network } from '../../api/types';

/**
 * Signatures of the chosen accounts, by network: the text of the post goes out with the signature
 * of each account, and must fit the limit of its network with each one.
 */
export type NetworkSignatures = Partial<Readonly<Record<Network, readonly string[]>>>;

/** What the editor shows: a new post, a draft taken up again, or a post read without changing it. */
export type ComposeKind = 'new' | 'editDraft' | 'readOnly';

/** Titles of the editor for one kind of post. */
export interface ComposeTitles {
  /** Title of the page, its heading of level 1, which ends the breadcrumb. */
  title: string;
  /** Title of the browser tab. */
  documentTitle: string;
}
