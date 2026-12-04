import { Button, Card } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useId, useMemo, useState } from 'react';

import { accountsQueryOptions } from '../../../api/accounts';
import { NotFoundPage } from '../../../components/NotFoundPage/NotFoundPage';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useToast } from '../../../hooks/useToast/useToast';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import {
  COMPOSE_TEXTS,
  DRAFT_TOASTS,
  FULL_PREVIEW_TEXTS,
  PRIMARY_LABELS,
} from '../constants/texts';
import { composeDraftStore } from '../store/composeDraftStore';
import { DEFAULT_COMPOSE_MODE } from '../store/constants';
import { getChosenAccounts, getNetworksOf } from '../utils/accounts';
import { getPreviewWhen } from '../utils/schedule';
import { AccountsCard } from './AccountsCard/AccountsCard';
import * as styles from './ComposePage.css';
import { ContentCard } from './ContentCard/ContentCard';
import { FullPreview } from './FullPreview/FullPreview';
import { useAutosaveDraft } from './hooks/useAutosaveDraft/useAutosaveDraft';
import { useComposeDraft } from './hooks/useComposeDraft/useComposeDraft';
import { useFocusFirstIssue } from './hooks/useFocusFirstIssue/useFocusFirstIssue';
import { usePublishPost } from './hooks/usePublishPost/usePublishPost';
import { PreviewCard } from './PreviewCard/PreviewCard';
import { ScheduleCard } from './ScheduleCard/ScheduleCard';
import { SentDialog } from './SentDialog/SentDialog';

/**
 * Editor of a post, from the Main mockup: the accounts it goes out on, one text with a counter
 * per network, "Programmation", and a preview per network. The post comes from the address:
 * `/publier` for a new one, `/publier/$postId` for a saved one.
 *
 * The draft saves itself one second after each change; a new one then takes the address of its
 * post. The text left unsaved survives a change of screen on this tab. The primary button
 * follows the mode of "Programmation": "Programmer" and "Publier maintenant" check what the post
 * lacks, tell it under the fields, then send it and open the dialog of the Scheduled or Published
 * mockup; "Enregistrer le brouillon" saves it at once and opens the drafts. "Aperçu plein écran"
 * opens the posts of each network over the whole window, with the same primary action. Viewers,
 * and a post that left the drafts, read it without changing it.
 *
 * The thread, the hashtags and mentions, and the media come with the next tickets (T11, T10f,
 * T12).
 */
export function ComposePage() {
  useDocumentTitle(PAGES.compose.documentTitle);
  const { postId } = useParams({ strict: false });
  const navigate = useNavigate();
  const { showToast } = useToast();
  const hasSession = useHasSession();
  const timeZone = useUserTimeZone();
  const accountsId = useId();
  const contentId = useId();
  const dateId = useId();
  const fieldIds = useMemo(
    () => ({ account_ids: accountsId, body: contentId, scheduled_at: dateId }),
    [accountsId, contentId, dateId],
  );
  const [isLeaving, setIsLeaving] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const { draft, isEditable, isMissing } = useComposeDraft({ postId });
  const { data } = useQuery({ ...accountsQueryOptions(), enabled: hasSession });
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
  });
  useFocusFirstIssue({ issues, fieldIds });

  if (isMissing) {
    return <NotFoundPage />;
  }

  const accounts = data?.items ?? [];
  const chosenAccounts = getChosenAccounts({ accounts, accountIds: draft?.accountIds ?? [] });
  const networks = getNetworksOf(chosenAccounts);
  const body = draft?.body ?? '';
  const mode = draft?.mode ?? DEFAULT_COMPOSE_MODE;
  const scheduledDate = draft?.scheduledDate ?? '';
  const scheduledTime = draft?.scheduledTime ?? '';
  const isLocked = !isEditable || draft === null;
  const isBusy = draft === null || isLeaving || isPublishing;
  const store = composeDraftStore.getState();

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

  /** Does what the primary button of the mode says. */
  function runPrimaryAction() {
    if (mode === 'draft') {
      void saveAndLeave();
      return;
    }
    void publish({ mode, networks });
  }

  /** Goes back to the editor, then does what the primary button of the mode says. */
  function runPrimaryActionFromPreview() {
    setIsPreviewOpen(false);
    runPrimaryAction();
  }

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={COMPOSE_TEXTS.eyebrow}
        title={COMPOSE_TEXTS.title}
        actions={
          <>
            <Button
              onClick={() => {
                setIsPreviewOpen(true);
              }}
            >
              {FULL_PREVIEW_TEXTS.open}
            </Button>
            {isEditable && (
              <Button variant="primary" disabled={isBusy} onClick={runPrimaryAction}>
                {PRIMARY_LABELS[mode]}
              </Button>
            )}
          </>
        }
      />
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
          <ContentCard
            id={contentId}
            body={body}
            onBodyChange={store.changeBody}
            networks={networks}
            readOnly={isLocked}
            error={issues.body}
          />
          <ScheduleCard
            mode={mode}
            onModeChange={store.changeMode}
            date={scheduledDate}
            onDateChange={store.changeScheduledDate}
            time={scheduledTime}
            onTimeChange={store.changeScheduledTime}
            repeat={draft?.repeat}
            onRepeatChange={store.changeRepeat}
            timeZone={timeZone}
            accountCount={chosenAccounts.length}
            dateId={dateId}
            dateError={issues.scheduled_at}
            disabled={isLocked}
          />
        </div>
        <aside className={styles.aside}>
          <PreviewCard
            body={body}
            accounts={chosenAccounts}
            when={getPreviewWhen({ mode, date: scheduledDate, time: scheduledTime })}
          />
          <Card tone="nav">
            <span className={styles.tipLabel}>{COMPOSE_TEXTS.tipLabel}</span>
            <p className={styles.tipText}>{COMPOSE_TEXTS.tip}</p>
          </Card>
        </aside>
      </div>
      <FullPreview
        open={isPreviewOpen}
        onClose={() => {
          setIsPreviewOpen(false);
        }}
        body={body}
        accounts={chosenAccounts}
        mode={mode}
        date={scheduledDate}
        time={scheduledTime}
        primaryLabel={isEditable ? PRIMARY_LABELS[mode] : undefined}
        primaryDisabled={isBusy}
        onPrimary={runPrimaryActionFromPreview}
      />
      <SentDialog post={sent?.post} mode={sent?.mode} timeZone={timeZone} onClose={dismissSent} />
    </div>
  );
}
