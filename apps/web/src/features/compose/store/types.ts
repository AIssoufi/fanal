/**
 * Mode of the "Programmation" section of the Main mockup, which sets the primary button: publish
 * now, schedule, or keep as a draft.
 */
export type ComposeMode = 'now' | 'schedule' | 'draft';

/** Mode that sends the post out of the drafts: publish now, or schedule. */
export type SendingMode = Exclude<ComposeMode, 'draft'>;

/** Draft in progress in the editor, as the store keeps it between two screens. */
export interface ComposeDraft {
  /** Id of the user who writes it: another user who signs in on the tab starts afresh. */
  ownerId: string;
  /** Id of the post once the API saved it, or `null` before its first saving. */
  postId: string | null;
  /** Text of the post, the first message of a thread. */
  body: string;
  /** Next messages of the thread, after the text, in their order; empty for a single post. */
  thread: string[];
  /** Ids of the accounts the post goes out on, in the order they were chosen. */
  accountIds: string[];
  /** Ids of the media of the library that the post shows, in their order; none by default. */
  mediaIds: string[];
  /** Mode chosen in "Programmation"; the API does not keep it. */
  mode: ComposeMode;
  /** Day of the "Date" field, `YYYY-MM-DD`, on the clock of the user, or empty. */
  scheduledDate: string;
  /** Time of the "Heure" field, `HH:MM`, on the clock of the user, or empty. */
  scheduledTime: string;
  /** Whether the post repeats each day at the same time ("Répéter cette publication chaque jour"). */
  repeat: boolean;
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
  /** Next messages of its thread, in their order; none for a single post. */
  thread?: string[];
  /** Ids of its accounts. */
  accountIds: string[];
  /** Ids of its media, in their order; none by default. */
  mediaIds?: string[];
  /** Day of its planned date on the clock of the user, `YYYY-MM-DD`; empty without one. */
  scheduledDate?: string;
  /** Time of its planned date on the clock of the user, `HH:MM`; the default time without one. */
  scheduledTime?: string;
  /** Whether it repeats each day. */
  repeat?: boolean;
}

/** Parameters of `startDraft` of {@link ComposeDraftState}. */
export interface StartDraftParams {
  /** Id of the user who writes. */
  ownerId: string;
  /** Saved post to resume; without one, the draft starts empty. */
  post?: ResumedPost;
}

/** Parameters of `changeThread` of {@link ComposeDraftState}. */
export interface ChangeThreadParams {
  /** New text of the post, the first message of the thread. */
  body: string;
  /** New next messages of the thread, in their order; empty for a single post. */
  thread: string[];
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
  /**
   * Changes the text and the next messages of the thread at once, as "Insérer le fil" does: one
   * change for the autosave. Without a draft, nothing changes.
   */
  changeThread: (params: ChangeThreadParams) => void;
  /** Adds an account to the draft in progress, or removes it when it is there. */
  toggleAccount: (accountId: string) => void;
  /**
   * Gives the draft in progress its media, in their order, as "Ajouter le média" does: one change
   * for the autosave, even with the same media, whose descriptions may have changed. Without a
   * draft, nothing changes.
   */
  changeMedia: (mediaIds: readonly string[]) => void;
  /** Chooses the mode of "Programmation"; the autosave has nothing new to send. */
  changeMode: (mode: ComposeMode) => void;
  /** Changes the day of the planned date, `YYYY-MM-DD`, or empties it. */
  changeScheduledDate: (date: string) => void;
  /** Changes the time of the planned date, `HH:MM`, or empties it. */
  changeScheduledTime: (time: string) => void;
  /** Sets whether the post repeats each day. */
  changeRepeat: (repeat: boolean) => void;
  /**
   * Records a saving of the API: the draft keeps the id of the post, and the changes up to the
   * revision sent are saved. A saving of another post, or of an older revision, changes nothing
   * more than it should.
   */
  markSaved: (params: MarkSavedParams) => void;
  /** Forgets the draft in progress, once it was saved and the user left the editor. */
  clearDraft: () => void;
}
