import { Button, Card } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useState } from 'react';

import { accountsQueryOptions } from '../../../api/accounts';
import { NotFoundPage } from '../../../components/NotFoundPage/NotFoundPage';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useToast } from '../../../hooks/useToast/useToast';
import { PAGES } from '../../../router/constants';
import { COMPOSE_TEXTS, DRAFT_TOASTS } from '../constants/texts';
import { composeDraftStore } from '../store/composeDraftStore';
import { getChosenAccounts, getNetworksOf } from '../utils/accounts';
import { AccountsCard } from './AccountsCard/AccountsCard';
import * as styles from './ComposePage.css';
import { ContentCard } from './ContentCard/ContentCard';
import { useAutosaveDraft } from './hooks/useAutosaveDraft/useAutosaveDraft';
import { useComposeDraft } from './hooks/useComposeDraft/useComposeDraft';
import { PreviewCard } from './PreviewCard/PreviewCard';

/**
 * Editor of a post, in draft mode, from the Main mockup: the accounts it goes out on, one text
 * with a counter per network, and a preview per network. The draft saves itself one second after
 * each change; a new one then takes the address of its post. "Enregistrer le brouillon" saves it
 * at once and opens the drafts. The text left unsaved survives a change of screen on this tab.
 * Viewers, and a post that left the drafts, read it without changing it. The post comes from the
 * address: `/publier` for a new one, `/publier/$postId` for a saved one.
 *
 * Scheduling, the full-screen preview, the thread, the media and the tools of the text come
 * with the next tickets (T10c, T11, T14, T10d).
 */
export function ComposePage() {
  useDocumentTitle(PAGES.compose.documentTitle);
  const { postId } = useParams({ strict: false });
  const navigate = useNavigate();
  const { showToast } = useToast();
  const hasSession = useHasSession();
  const [isLeaving, setIsLeaving] = useState(false);
  const { draft, isEditable, isMissing } = useComposeDraft({ postId });
  const { data } = useQuery({ ...accountsQueryOptions(), enabled: hasSession });
  const { saveNow } = useAutosaveDraft({
    enabled: isEditable,
    onCreated: (createdId) => {
      void navigate({ to: '/publier/$postId', params: { postId: createdId }, replace: true });
    },
  });

  if (isMissing) {
    return <NotFoundPage />;
  }

  const accounts = data?.items ?? [];
  const chosenAccounts = getChosenAccounts({ accounts, accountIds: draft?.accountIds ?? [] });
  const body = draft?.body ?? '';
  const { changeBody, toggleAccount, clearDraft } = composeDraftStore.getState();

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
    clearDraft();
  }

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={COMPOSE_TEXTS.eyebrow}
        title={COMPOSE_TEXTS.title}
        actions={
          isEditable && (
            <Button
              variant="primary"
              disabled={draft === null || isLeaving}
              onClick={() => void saveAndLeave()}
            >
              {COMPOSE_TEXTS.saveDraft}
            </Button>
          )
        }
      />
      <div className={styles.columns}>
        <div className={styles.main}>
          <AccountsCard
            accounts={accounts}
            selectedIds={draft?.accountIds}
            onToggle={toggleAccount}
            disabled={!isEditable || draft === null}
          />
          <ContentCard
            body={body}
            onBodyChange={changeBody}
            networks={getNetworksOf(chosenAccounts)}
            readOnly={!isEditable || draft === null}
          />
        </div>
        <aside className={styles.aside}>
          <PreviewCard body={body} accounts={chosenAccounts} />
          <Card tone="nav">
            <span className={styles.tipLabel}>{COMPOSE_TEXTS.tipLabel}</span>
            <p className={styles.tipText}>{COMPOSE_TEXTS.tip}</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
