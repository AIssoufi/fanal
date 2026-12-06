import { Button, Card, SegmentedControl } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useId, useMemo, useState } from 'react';

import { accountsQueryOptions } from '../../../api/accounts';
import type { AccountResponse } from '../../../api/types';
import { mediaQueryOptions } from '../../../api/media';
import { postQueryOptions } from '../../../api/posts';
import { NotFoundPage } from '../../../components/NotFoundPage/NotFoundPage';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useMediaQuery } from '../../../hooks/useMediaQuery/useMediaQuery';
import { useRequiresReview } from '../../../hooks/useRequiresReview/useRequiresReview';
import { useToast } from '../../../hooks/useToast/useToast';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PHONE_MEDIA, TABLET_ONLY_MEDIA } from '../../../styles/media';
import { COMPOSE_TEXTS, DRAFT_TOASTS, FULL_PREVIEW_TEXTS } from '../constants/texts';
import { composeDraftStore } from '../store/composeDraftStore';
import { DEFAULT_COMPOSE_MODE } from '../store/constants';
import { getChosenAccounts, getNetworksOf } from '../utils/accounts';
import { getNetworkSignatures } from '../utils/signature';
import { getUsualSlots } from '../utils/slots';
import { getDraftMedia } from '../utils/media';
import {
  getAllowedMode,
  getPhonePrimaryLabel,
  getPrimaryLabel,
  getSubmissionNote,
} from '../utils/review';
import { getPreviewWhen } from '../utils/schedule';
import { formatComposeEyebrow, getComposeDocumentTitle, getComposeTitle } from '../utils/title';
import { AccountsCard } from './AccountsCard/AccountsCard';
import * as styles from './ComposePage.css';
import { COMPOSE_VIEWS } from './constants';
import { ContentCard } from './ContentCard/ContentCard';
import { FailedPostDialog } from './FailedPostDialog/FailedPostDialog';
import { FullPreview } from './FullPreview/FullPreview';
import { useAutosaveDraft } from './hooks/useAutosaveDraft/useAutosaveDraft';
import { useComposeDraft } from './hooks/useComposeDraft/useComposeDraft';
import { useFailureScreen } from './hooks/useFailureScreen/useFailureScreen';
import { useFocusFirstIssue } from './hooks/useFocusFirstIssue/useFocusFirstIssue';
import { usePublishPost } from './hooks/usePublishPost/usePublishPost';
import { useRequestedChanges } from './hooks/useRequestedChanges/useRequestedChanges';
import { MediaPicker } from './MediaPicker/MediaPicker';
import { PhoneActionBar } from './PhoneActionBar/PhoneActionBar';
import { PhoneHeader } from './PhoneHeader/PhoneHeader';
import { PhoneSchedule } from './PhoneSchedule/PhoneSchedule';
import { PreviewCard } from './PreviewCard/PreviewCard';
import { RequestedChangesNotice } from './RequestedChangesNotice/RequestedChangesNotice';
import { ScheduleCard } from './ScheduleCard/ScheduleCard';
import type { ScheduleFieldsProps } from './ScheduleFields/ScheduleFields';
import { SentDialog } from './SentDialog/SentDialog';
import { ThreadCard } from './ThreadCard/ThreadCard';
import { ThreadDialog } from './ThreadDialog/ThreadDialog';
import type { ComposeView } from './types';

/** Thread of a post that has none, or before the draft arrives. */
const NO_THREAD: readonly string[] = [];

/** Media of a post that has none, or before the draft arrives. */
const NO_MEDIA_IDS: readonly string[] = [];

/** Accounts of the workspace before their first read. */
const NO_ACCOUNTS: readonly AccountResponse[] = [];

/**
 * Editor of a post, from the Main mockup: the accounts it goes out on, one text with a counter
 * per network, its thread, "Programmation", and a preview per network. The post comes from the address:
 * `/publier` for a new one, `/publier/$postId` for a saved one.
 *
 * The draft saves itself one second after each change; a new one then takes the address of its
 * post. The text left unsaved survives a change of screen on this tab. The primary button
 * follows the mode of "Programmation": "Programmer" and "Publier maintenant" check what the post
 * lacks, tell it under the fields, then send it and open the dialog of the Scheduled or Published
 * mockup; "Enregistrer le brouillon" saves it at once and opens the drafts. "Aperçu plein écran"
 * opens the posts of each network over the whole window, with the same primary action. "Fil de
 * publications" lists the messages of the thread, which the "Créer un fil" dialog writes. The
 * media of the post follow its text; the "Ajouter un média" dialog chooses them in the library and
 * describes its images. Viewers, and a post that left the drafts, read it without changing it.
 * The title says which: « Nouvelle publication », « Modifier le brouillon » for a saved post that
 * may change, « Publication » for one read without changing it; the browser tab follows it,
 * « Fanal, nouvelle publication », « Fanal, modifier le brouillon » or « Fanal, publication ».
 *
 * An editor whose posts go through a review, who picks an account that asks one of the editors,
 * or whose post a review sent back, has no "Publier maintenant": "Soumettre pour validation", with
 * « Un administrateur relira cette publication avant son envoi. » under it, submits the post to the
 * admins, then opens "Publication soumise". A post that an
 * admin sent back shows their comment in a banner above the cards.
 *
 * On a tablet, from the TabletCompose mockup, the header has no breadcrumb, and « Écrire » and
 * « Aperçu » take the place of "Aperçu plein écran": the preview then shows in place of the text and
 * its thread, and the page has no column on the right. On a phone, from the MobileCompose mockup,
 * the header holds « Annuler » and the « Aperçu » switch, the accounts scroll on one row, and the
 * primary button, « Programmer sur 3 comptes », waits in a bar at the bottom. "Programmation" is
 * a button there, which opens its fields in the « Quand publier ? » panel.
 *
 * The hashtags and mentions come with T10f, the import of media with T12d.
 */
export function ComposePage() {
  const { postId } = useParams({ strict: false });
  const navigate = useNavigate();
  const { showToast } = useToast();
  const hasSession = useHasSession();
  const timeZone = useUserTimeZone();
  const accountsId = useId();
  const contentId = useId();
  const threadId = useId();
  const dateId = useId();
  const mediaButtonId = useId();
  const scheduleButtonId = useId();
  const submissionNoteId = useId();
  const isTablet = useMediaQuery(TABLET_ONLY_MEDIA);
  const isPhone = useMediaQuery(PHONE_MEDIA);
  // On a phone, the date waits in a closed panel: its button takes the focus in its place.
  const scheduleFieldId = isPhone ? scheduleButtonId : dateId;
  const fieldIds = useMemo(
    () => ({
      account_ids: accountsId,
      body: contentId,
      media: mediaButtonId,
      thread: threadId,
      scheduled_at: scheduleFieldId,
    }),
    [accountsId, contentId, mediaButtonId, threadId, scheduleFieldId],
  );
  const [isLeaving, setIsLeaving] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isThreadOpen, setIsThreadOpen] = useState(false);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [view, setView] = useState<ComposeView>('write');
  const { draft, isEditable, isMissing } = useComposeDraft({ postId });
  const titleParams = { isSavedPost: postId !== undefined, isEditable };
  useDocumentTitle(getComposeDocumentTitle(titleParams));
  const { data: savedPost } = useQuery({
    ...postQueryOptions(postId ?? ''),
    enabled: postId !== undefined && hasSession,
    throwOnError: false,
  });
  const failureScreen = useFailureScreen(savedPost);
  const requestedChanges = useRequestedChanges(savedPost);
  const { data } = useQuery({ ...accountsQueryOptions(), enabled: hasSession });
  const accounts = data?.items ?? NO_ACCOUNTS;
  const chosenAccounts = getChosenAccounts({ accounts, accountIds: draft?.accountIds ?? [] });
  const isSentBack = savedPost?.status === 'changes_requested';
  const requiresReview = useRequiresReview({ accounts: chosenAccounts, isSentBack });
  const mediaIds = draft?.mediaIds ?? NO_MEDIA_IDS;
  const { data: library } = useQuery({
    ...mediaQueryOptions(),
    enabled: hasSession && mediaIds.length > 0,
    throwOnError: false,
  });
  const { saveNow } = useAutosaveDraft({
    enabled: isEditable,
    timeZone,
    onCreated: (createdId) => {
      void navigate({ to: '/publier/$postId', params: { postId: createdId }, replace: true });
    },
  });
  const { publish, isPublishing, issues, sent, dismissSent } = usePublishPost({
    saveNow,
    timeZone,
    requiresReview,
  });
  useFocusFirstIssue({ issues, fieldIds });

  if (isMissing) {
    return <NotFoundPage />;
  }

  const networks = getNetworksOf(chosenAccounts);
  const signatures = getNetworkSignatures(chosenAccounts);
  const usualSlots = getUsualSlots(chosenAccounts);
  const body = draft?.body ?? '';
  const thread = draft?.thread ?? NO_THREAD;
  const media = getDraftMedia({ library: library?.items ?? [], mediaIds });
  const mode = getAllowedMode({ mode: draft?.mode ?? DEFAULT_COMPOSE_MODE, requiresReview });
  const primaryLabel = getPrimaryLabel({ mode, requiresReview });
  const submissionNote = isEditable ? getSubmissionNote({ mode, requiresReview }) : undefined;
  const scheduledDate = draft?.scheduledDate ?? '';
  const scheduledTime = draft?.scheduledTime ?? '';
  const title = getComposeTitle(titleParams);
  const isLocked = !isEditable || draft === null;
  const isBusy = draft === null || isLeaving || isPublishing;
  const isBelowDesktop = isTablet || isPhone;
  const isPreviewing = isBelowDesktop && view === 'preview';
  const store = composeDraftStore.getState();
  const scheduleFields = {
    mode,
    onModeChange: store.changeMode,
    date: scheduledDate,
    onDateChange: store.changeScheduledDate,
    time: scheduledTime,
    onTimeChange: store.changeScheduledTime,
    repeat: draft?.repeat,
    onRepeatChange: store.changeRepeat,
    timeZone,
    accountCount: chosenAccounts.length,
    dateError: issues.scheduled_at,
    disabled: isLocked,
    requiresReview,
    slots: usualSlots,
  } satisfies ScheduleFieldsProps;
  const previewWhen = getPreviewWhen({ mode, date: scheduledDate, time: scheduledTime });

  /** Saves the draft at once, then opens the drafts; a failure keeps the user here. */
  async function saveAndLeave() {
    setIsLeaving(true);
    const isSaved = await saveNow();
    if (!isSaved) {
      setIsLeaving(false);
      return;
    }
    showToast({ message: DRAFT_TOASTS.saved });
    await navigate({ to: '/brouillons' });
    store.clearDraft();
  }

  /**
   * Does what the primary button of the mode says, from the fields of the text on a tablet or a
   * phone, where a lack of the text or of its thread may show.
   */
  function runPrimaryAction() {
    setView('write');
    if (mode === 'draft') {
      void saveAndLeave();
      return;
    }
    void publish({ mode, networks, signatures, media });
  }

  /** Goes back to the editor, then does what the primary button of the mode says. */
  function runPrimaryActionFromPreview() {
    setIsPreviewOpen(false);
    runPrimaryAction();
  }

  return (
    <div className={styles.page}>
      {isPhone ? (
        <PhoneHeader
          title={title}
          isPreviewing={isPreviewing}
          onPreviewChange={(isNextPreview) => {
            setView(isNextPreview ? 'preview' : 'write');
          }}
        />
      ) : (
        <PageHeader
          eyebrow={isTablet ? undefined : formatComposeEyebrow(title)}
          title={title}
          actionsNote={submissionNote}
          actionsNoteId={submissionNoteId}
          actions={
            <>
              {isTablet ? (
                <SegmentedControl
                  label={COMPOSE_TEXTS.views}
                  options={COMPOSE_VIEWS}
                  value={view}
                  onChange={setView}
                />
              ) : (
                <Button
                  onClick={() => {
                    setIsPreviewOpen(true);
                  }}
                >
                  {FULL_PREVIEW_TEXTS.open}
                </Button>
              )}
              {isEditable && (
                <Button
                  variant="primary"
                  disabled={isBusy}
                  onClick={runPrimaryAction}
                  aria-describedby={submissionNote === undefined ? undefined : submissionNoteId}
                >
                  {primaryLabel}
                </Button>
              )}
            </>
          }
        />
      )}
      <div className={styles.content}>
        <RequestedChangesNotice request={requestedChanges} />
        <div className={styles.columns}>
          <div className={styles.main}>
            <AccountsCard
              id={accountsId}
              accounts={accounts}
              selectedIds={draft?.accountIds}
              onToggle={store.toggleAccount}
              disabled={isLocked}
              error={issues.account_ids}
            />
            {isPreviewing ? (
              <div className={styles.tabletPreview}>
                <PreviewCard
                  body={body}
                  accounts={chosenAccounts}
                  when={previewWhen}
                  media={media}
                />
              </div>
            ) : (
              <>
                <ContentCard
                  id={contentId}
                  body={body}
                  onBodyChange={store.changeBody}
                  networks={networks}
                  signatures={signatures}
                  readOnly={isLocked}
                  error={issues.body}
                  media={media}
                  onAddMedia={() => {
                    setIsMediaOpen(true);
                  }}
                  mediaButtonId={mediaButtonId}
                  mediaError={issues.media}
                />
                <ThreadCard
                  id={threadId}
                  body={body}
                  thread={thread}
                  signatures={signatures}
                  readOnly={isLocked}
                  error={issues.thread}
                  onEdit={() => {
                    setIsThreadOpen(true);
                  }}
                />
              </>
            )}
            {isPhone ? (
              <PhoneSchedule {...scheduleFields} buttonId={scheduleButtonId} />
            ) : (
              <ScheduleCard {...scheduleFields} dateId={dateId} />
            )}
          </div>
          {!isBelowDesktop && (
            <aside className={styles.aside}>
              <PreviewCard body={body} accounts={chosenAccounts} when={previewWhen} media={media} />
              <Card tone="nav">
                <span className={styles.tipLabel}>{COMPOSE_TEXTS.tipLabel}</span>
                <p className={styles.tipText}>{COMPOSE_TEXTS.tip}</p>
              </Card>
            </aside>
          )}
        </div>
      </div>
      {isPhone && isEditable && (
        <PhoneActionBar
          label={getPhonePrimaryLabel({
            mode,
            requiresReview,
            accountCount: chosenAccounts.length,
          })}
          disabled={isBusy}
          onAction={runPrimaryAction}
          note={submissionNote}
        />
      )}
      <FullPreview
        open={isPreviewOpen}
        onClose={() => {
          setIsPreviewOpen(false);
        }}
        body={body}
        messageCount={thread.length + 1}
        accounts={chosenAccounts}
        media={media}
        mode={mode}
        date={scheduledDate}
        time={scheduledTime}
        primaryLabel={isEditable ? primaryLabel : undefined}
        primaryDisabled={isBusy}
        onPrimary={runPrimaryActionFromPreview}
      />
      <ThreadDialog
        open={isThreadOpen}
        body={body}
        thread={thread}
        signatures={signatures}
        onInsert={(values) => {
          store.changeThread(values);
          setIsThreadOpen(false);
        }}
        onClose={() => {
          setIsThreadOpen(false);
        }}
      />
      <MediaPicker
        open={isMediaOpen}
        selectedIds={mediaIds}
        timeZone={timeZone}
        onAdd={(chosenIds) => {
          store.changeMedia(chosenIds);
          setIsMediaOpen(false);
        }}
        onClose={() => {
          setIsMediaOpen(false);
        }}
      />
      <SentDialog post={sent?.post} mode={sent?.mode} timeZone={timeZone} onClose={dismissSent} />
      <FailedPostDialog
        post={failureScreen.isOpen ? savedPost : undefined}
        timeZone={timeZone}
        onClose={() => {
          failureScreen.close();
          void navigate({ to: '/' });
        }}
        onEdited={failureScreen.close}
      />
    </div>
  );
}
