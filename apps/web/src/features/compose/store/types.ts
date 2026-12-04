/** Draft in progress in the editor, as the store keeps it between two screens. */
export interface ComposeDraft {
  /** Id of the user who writes it: another user who signs in on the tab starts afresh. */
  ownerId: string;
  /** Id of the post once the API saved it, or `null` before its first saving. */
  postId: string | null;
  /** Text of the post. */
  body: string;
  /** Ids of the accounts the post goes out on, in the order they were chosen. */
  accountIds: string[];
  /** Number of changes made in the editor, which the autosave compares with `savedRevision`. */
  revision: number;
  /** Revision that the API saved last: the draft holds unsaved changes while it is lower. */
  savedRevision: number;
}

/** Post to resume in the editor, as the API gave it. */
export interface ResumedPost {
  /** Id of the post. */
  id: string;
  /** Text of the post. */
  body: string;
  /** Ids of its accounts. */
  accountIds: string[];
}

/** Parameters of `startDraft` of {@link ComposeDraftState}. */
export interface StartDraftParams {
  /** Id of the user who writes. */
  ownerId: string;
  /** Saved post to resume; without one, the draft starts empty. */
  post?: ResumedPost;
}

/** Parameters of `markSaved` of {@link ComposeDraftState}. */
export interface MarkSavedParams {
  /** Id of the post that the API saved. */
  postId: string;
  /** Revision of the draft that the saving sent. */
  revision: number;
}

/** State of the store of the draft in progress. */
export interface ComposeDraftState {
  /** Draft in progress, or `null` before the editor opens or once it was saved and left. */
  draft: ComposeDraft | null;
  /** Starts a draft, empty or from a saved post, in place of the one in progress. */
  startDraft: (params: StartDraftParams) => void;
  /** Changes the text of the draft in progress. Without a draft, nothing changes. */
  changeBody: (body: string) => void;
  /** Adds an account to the draft in progress, or removes it when it is there. */
  toggleAccount: (accountId: string) => void;
  /**
   * Records a saving of the API: the draft keeps the id of the post, and the changes up to the
   * revision sent are saved. A saving of another post, or of an older revision, changes nothing
   * more than it should.
   */
  markSaved: (params: MarkSavedParams) => void;
  /** Forgets the draft in progress, once it was saved and the user left the editor. */
  clearDraft: () => void;
}
