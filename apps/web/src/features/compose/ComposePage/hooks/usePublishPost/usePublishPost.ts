import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useStore } from 'zustand';

import { ApiError } from '../../../../../api/ApiError';
import { POSTS_QUERY_KEY, UNPROCESSABLE_STATUS } from '../../../../../api/constants';
import { postQueryOptions, publishPostNow, schedulePost } from '../../../../../api/posts';
import { submitPost } from '../../../../../api/reviews';
import type { Network, PostResponse } from '../../../../../api/types';
import { DEFAULT_TIME_ZONE } from '../../../../../constants/locale';
import { useToast } from '../../../../../hooks/useToast/useToast';
import { fromZonedDateTime } from '../../../../../utils/timeZones';
import { PUBLISH_FAILED_TOAST } from '../../../constants/texts';
import { composeDraftStore } from '../../../store/composeDraftStore';
import type { SendingMode } from '../../../store/types';
import type { NetworkSignatures } from '../../../types';
import type { DescribedMedia } from '../../../utils/media';
import {
  getPublishIssues,
  hasPublishIssues,
  type PublishIssues,
  readApiPublishIssues,
} from '../../../utils/publishing';

/** Parameters of {@link usePublishPost}. */
export interface UsePublishPostParams {
  /**
   * Saves the draft at once, after any saving in progress; resolves whether the API saved it.
   * Without it, the draft is taken as saved.
   */
  saveNow?: () => Promise<boolean>;
  /**
   * IANA time zone of the user, the clock of the planned date.
   *
   * @default 'Europe/Paris'
   */
  timeZone?: string;
  /**
   * Whether the posts of the user go through a review: the post is then submitted to the admins
   * (`POST /posts/{post_id}/submit`) instead of scheduled.
   *
   * @default false
   */
  requiresReview?: boolean;
}

/** How a post left the drafts: scheduled, published now, or submitted to the admins. */
export type SentMode = SendingMode | 'submit';

/** Parameters of {@link sendPost}. */
interface SendPostParams {
  /** Id of the saved draft. */
  postId: string;
  /** How it goes out, once reviewed when it must be. */
  mode: SentMode;
}

/**
 * Asks the API to send a saved draft out: to schedule it, publish it now or submit it.
 *
 * @param params The draft and how it goes out.
 * @returns The post, as the API answers it.
 */
async function sendPost({ postId, mode }: SendPostParams): Promise<PostResponse> {
  if (mode === 'submit') {
    return submitPost(postId);
  }
  return mode === 'schedule' ? schedulePost(postId) : publishPostNow(postId);
}

/** Parameters of `publish` of {@link UsePublishPostResult}. */
export interface PublishParams {
  /** How the post goes out: scheduled, or published now. */
  mode: SendingMode;
  /** Networks of the chosen accounts, whose limits the text must fit. */
  networks: readonly Network[];
  /** Signatures of the chosen accounts, by network, which the text counts; none by default. */
  signatures?: NetworkSignatures;
  /** Media of the post, each image of which needs a description; none by default. */
  media?: readonly DescribedMedia[];
}

/** Post that went out, which the confirmation dialog shows. */
export interface SentPost {
  /** Post that the API answered. */
  post: PostResponse;
  /** How it went out. */
  mode: SentMode;
}

/** What {@link usePublishPost} gives the editor. */
export interface UsePublishPostResult {
  /** Sends the draft in progress out, once it lacks nothing; resolves when it is done. */
  publish: (params: PublishParams) => Promise<void>;
  /** Whether a sending is in progress, to disable the primary button. */
  isPublishing: boolean;
  /** What the last try found missing, by field, until the draft or its mode changes. */
  issues: PublishIssues;
  /** Post that went out, until the user closes its dialog. */
  sent: SentPost | null;
  /** Closes the dialog of the post that went out. */
  dismissSent: () => void;
}

/** What a try found missing, with the state of the draft it checked. */
interface FailedTry {
  /** Revision of the draft that the try checked. */
  revision: number;
  /** Mode of the try. */
  mode: SendingMode;
  /** What the post lacked, by field. */
  issues: PublishIssues;
}

/** No issue: the fields show no error. */
const NO_ISSUES: PublishIssues = {};

/**
 * Sends the draft in progress out of the drafts, as "Programmer" and "Publier maintenant" do.
 * It first checks what the post lacks, as the API does: an account, a text that fits each
 * network, a description for each image and, to schedule, a planned date ahead of now. Then it saves the draft at once and asks
 * the API to schedule it (`POST /posts/{post_id}/schedule`) or publish it now
 * (`POST /posts/{post_id}/publish-now`); the post of an editor whose posts go through a review is
 * submitted to the admins instead (`POST /posts/{post_id}/submit`). Once sent, the draft in
 * progress is forgotten and the post waits for its confirmation dialog.
 *
 * What a try finds missing shows under the fields until the user changes the draft or its mode.
 * A refusal of the API for another reason shows an error toast with "Réessayer"; a failed saving
 * shows its own toast.
 *
 * @param params How to save the draft at once, the time zone of the user, and whether their
 *   posts go through a review.
 * @returns How to send the draft, the missing values and the post sent.
 */
export function usePublishPost({
  saveNow,
  timeZone = DEFAULT_TIME_ZONE,
  requiresReview = false,
}: UsePublishPostParams = {}): UsePublishPostResult {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const draft = useStore(composeDraftStore, (state) => state.draft);
  const [failedTry, setFailedTry] = useState<FailedTry | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [sent, setSent] = useState<SentPost | null>(null);

  const publish = useCallback(
    async ({ mode, networks, signatures, media }: PublishParams): Promise<void> => {
      /** Sends the draft once, which the toast of a failure sends again. */
      async function attempt(): Promise<void> {
        const current = composeDraftStore.getState().draft;
        if (!current) {
          return;
        }
        const scheduledAt = fromZonedDateTime({
          date: current.scheduledDate,
          time: current.scheduledTime,
          timeZone,
        });
        const issues = getPublishIssues({
          body: current.body,
          thread: current.thread,
          networks,
          signatures,
          media,
          mode,
          scheduledAt,
          now: new Date(),
        });
        if (hasPublishIssues(issues)) {
          setFailedTry({ revision: current.revision, mode, issues });
          return;
        }
        setFailedTry(null);
        setIsPublishing(true);
        try {
          const isSaved = saveNow ? await saveNow() : true;
          const postId = composeDraftStore.getState().draft?.postId;
          if (!isSaved || !postId) {
            return;
          }
          const sentMode: SentMode = requiresReview ? 'submit' : mode;
          const post = await sendPost({ postId, mode: sentMode });
          queryClient.setQueryData(postQueryOptions(post.id).queryKey, post);
          void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
          composeDraftStore.getState().clearDraft();
          setSent({ post, mode: sentMode });
        } catch (error) {
          const isRefusal = error instanceof ApiError && error.status === UNPROCESSABLE_STATUS;
          const refused = isRefusal ? readApiPublishIssues(error.problem?.errors) : NO_ISSUES;
          if (hasPublishIssues(refused)) {
            const revision = composeDraftStore.getState().draft?.revision ?? current.revision;
            setFailedTry({ revision, mode, issues: refused });
            return;
          }
          showToast({
            tone: 'error',
            message: PUBLISH_FAILED_TOAST.message,
            actionLabel: PUBLISH_FAILED_TOAST.retry,
            onAction: () => void attempt(),
          });
        } finally {
          setIsPublishing(false);
        }
      }

      await attempt();
    },
    [queryClient, requiresReview, saveNow, showToast, timeZone],
  );

  const dismissSent = useCallback(() => {
    setSent(null);
  }, []);

  const isTryOfDraft =
    failedTry !== null &&
    draft !== null &&
    draft.revision === failedTry.revision &&
    draft.mode === failedTry.mode;

  return {
    publish,
    isPublishing,
    issues: isTryOfDraft ? failedTry.issues : NO_ISSUES,
    sent,
    dismissSent,
  };
}
