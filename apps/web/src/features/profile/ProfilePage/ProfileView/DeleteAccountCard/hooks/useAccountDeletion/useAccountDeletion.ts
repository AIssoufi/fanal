import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  type RefObject,
  type SubmitEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { deleteAccount, deletionPreviewQueryOptions } from '../../../../../../../api/deletion';
import { ApiError } from '../../../../../../../api/ApiError';
import { isSessionRefused } from '../../../../../../../api/session/utils';
import type { DeletionPreviewResponse, DeletionRequest } from '../../../../../../../api/types';
import { useFocusRequest } from '../../../../../../../hooks/useFocusRequest/useFocusRequest';
import { useScrollIntoView } from '../../../../../../../hooks/useScrollIntoView/useScrollIntoView';
import { useToast } from '../../../../../../../hooks/useToast/useToast';
import type { AccountDeletionOutcome } from '../../../../../../../router/types';
import { AFTER_LOGOUT_PATH } from '../../../../../../auth/constants/forms';
import { AUTH_MESSAGES } from '../../../../../../auth/constants/messages';
import { useLeaveSession } from '../../../../../../auth/hooks/useLeaveSession/useLeaveSession';
import {
  type DeletionResult,
  deletionResultStore,
} from '../../../../../../auth/store/deletionResultStore';
import { DELETION_DEFAULT_VALUES, DELETION_REFUSALS } from '../../../../../constants/deletion';
import { accountDeletionSchema } from '../../../../../schemas';
import type { AccountDeletionFormValues, DeletionRefusal } from '../../../../../types';
import {
  getDeletionRefusal,
  getProofOutcomeRefusal,
  getProofStartRefusal,
  isLastAdminRefusal,
  toOnlyAdminPreview,
} from '../../../../../utils/deletion';
import { useGoogleProof } from '../useGoogleProof/useGoogleProof';

/** Dialog of the deletion: the confirmation, or what the only admin of a team has to do first. */
export type DeletionDialogName = 'confirmation' | 'onlyAdmin';

/** Parameters of {@link useAccountDeletion}. */
export interface UseAccountDeletionParams {
  /** Address of the account, named when the user chose another Google account. */
  email: string;
  /** Whether the account has a password; one without proves itself with Google alone. */
  hasPassword: boolean;
  /** Outcome of the proof with Google, from the address of the page: it opens the dialog again. */
  outcome?: AccountDeletionOutcome;
  /** Takes the outcome out of the address, so that a reload does not open the dialog again. */
  onOutcomeRead?: () => void;
}

/** State and actions of the deletion of the account, from {@link useAccountDeletion}. */
export interface AccountDeletion {
  /** What the deletion removes and leaves, once read; it stays after the dialog closes. */
  preview: DeletionPreviewResponse | undefined;
  /** Dialog on the screen, if any. */
  openDialog: DeletionDialogName | undefined;
  /** Whether the preview is on its way, before the dialog opens. */
  isReading: boolean;
  /** Whether the deletion is on its way. */
  isDeleting: boolean;
  /** Whether the user is back from Google with their identity confirmed. */
  isConfirmed: boolean;
  /** Whether the proof with Google is starting. */
  isStartingGoogle: boolean;
  /** Refusal to show above the buttons, other than the one of the password field. */
  refusal: DeletionRefusal | undefined;
  /** Form of the password. */
  form: UseFormReturn<AccountDeletionFormValues>;
  /** Reads the preview, then opens the dialog that suits it. */
  open: () => void;
  /** Closes the dialog and forgets the proof; does nothing while the deletion is on its way. */
  close: () => void;
  /** Deletes the account, or tells what is missing. */
  submit: (event: SubmitEvent<HTMLFormElement>) => void;
  /** Starts the proof with Google. */
  confirmWithGoogle: () => void;
  /** Button that opens the dialog, which takes the focus back when it closes. */
  openButtonRef: RefObject<HTMLButtonElement | null>;
  /** « Continuer avec Google », which takes the focus after a refusal of Google. */
  googleButtonRef: RefObject<HTMLButtonElement | null>;
  /** « Identité confirmée », which takes the focus back from Google. */
  confirmedRef: RefObject<HTMLParagraphElement | null>;
  /** Refusal above the buttons, which comes into view: the dialog scrolls on a phone. */
  refusalRef: RefObject<HTMLDivElement | null>;
}

/** What the confirmation shows when it opens. */
interface OpeningState {
  /** Whether the user is back from Google with their identity confirmed. */
  isConfirmed: boolean;
  /** Refusal of Google to show. */
  refusal?: DeletionRefusal;
}

/** Confirmation opened from the card, before any proof. */
const NEW_CONFIRMATION: OpeningState = { isConfirmed: false };

/** Status from which an error of the API comes from the server, not from the request. */
const SERVER_ERROR_STATUS = 500;

/**
 * Drives the deletion of the account, as the decision on #263 describes it: the dialog opens on
 * a fresh reading of what goes and what stays, the user proves who they are with their password
 * or with Google, and every refusal says so without a change. Once the account is deleted, the
 * session closes and the sign-in page says it.
 *
 * The deletion never waits for the network to come back, unlike a mutation of TanStack Query: it
 * would then happen after the user gave up. When no answer comes, the account may be deleted, or
 * may not: a next try that finds the session gone then leaves for the sign-in page too, which asks
 * the user to check, and never says that the account is deleted (decision on #301).
 *
 * @param params The account, and the outcome of a proof with Google.
 * @returns The state of the dialog and its actions.
 */
export function useAccountDeletion({
  email,
  hasPassword,
  outcome,
  onOutcomeRead,
}: UseAccountDeletionParams): AccountDeletion {
  const queryClient = useQueryClient();
  const leaveSession = useLeaveSession();
  const { showToast } = useToast();
  const form = useForm<AccountDeletionFormValues>({
    resolver: zodResolver(accountDeletionSchema),
    defaultValues: DELETION_DEFAULT_VALUES,
  });
  const { ref: openButtonRef, requestFocus: focusOpenButton } =
    useFocusRequest<HTMLButtonElement>();
  const { ref: googleButtonRef, requestFocus: focusGoogleButton } =
    useFocusRequest<HTMLButtonElement>();
  const { ref: confirmedRef, requestFocus: focusConfirmed } =
    useFocusRequest<HTMLParagraphElement>();
  const [preview, setPreview] = useState<DeletionPreviewResponse>();
  const [openDialog, setOpenDialog] = useState<DeletionDialogName>();
  const [isReading, setIsReading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [refusal, setRefusal] = useState<DeletionRefusal>();
  // After the focus requests: a refusal of Google shows under the button that takes the focus.
  const refusalRef = useScrollIntoView<HTMLDivElement>(refusal);
  const lastReadingRef = useRef(0);
  // The state changes on the next render: the ref stops a second sending of the same render.
  const isDeletingRef = useRef(false);
  const mayBeDeletedRef = useRef(false);
  const googleProof = useGoogleProof({
    onRefused: (error) => {
      showRefusal(getProofStartRefusal(error));
    },
  });

  // A page left before the answer opens no dialog and shows no toast.
  useEffect(
    () => () => {
      lastReadingRef.current += 1;
    },
    [],
  );

  /** Forgets the password typed, the proof and the refusal. */
  function resetConfirmation(): void {
    form.reset(DELETION_DEFAULT_VALUES);
    setIsConfirmed(false);
    setRefusal(undefined);
    mayBeDeletedRef.current = false;
  }

  /** Shows why nothing was deleted, and moves the focus to what the user has to do next. */
  function showRefusal(newRefusal: DeletionRefusal): void {
    if (newRefusal.place === 'password') {
      form.setValue('password', '');
      form.setError('password', { message: newRefusal.message }, { shouldFocus: true });
      return;
    }
    // A copy: the same refusal given twice comes into view twice.
    setRefusal({ ...newRefusal });
    if (newRefusal.place === 'google') {
      setIsConfirmed(false);
      focusGoogleButton();
    }
  }

  /** Reads what the deletion changes, then opens the dialog that suits it. */
  async function openWith(opening: OpeningState): Promise<void> {
    lastReadingRef.current += 1;
    const thisReading = lastReadingRef.current;
    setIsReading(true);
    let latest: DeletionPreviewResponse | undefined;
    let failure: unknown;
    try {
      latest = await queryClient.query(deletionPreviewQueryOptions());
    } catch (error) {
      failure = error;
    }
    if (lastReadingRef.current !== thisReading) {
      return;
    }
    setIsReading(false);
    if (latest === undefined) {
      // The dialog of the expired session shows by itself.
      if (!isSessionRefused(failure)) {
        showToast({
          tone: 'error',
          message: AUTH_MESSAGES.serverUnreachable,
          actionLabel: AUTH_MESSAGES.retry,
          onAction: () => void openWith(opening),
        });
      }
      return;
    }
    resetConfirmation();
    setPreview(latest);
    if (latest.is_only_admin) {
      setOpenDialog('onlyAdmin');
      return;
    }
    setOpenDialog('confirmation');
    if (opening.refusal !== undefined) {
      showRefusal(opening.refusal);
      return;
    }
    if (opening.isConfirmed) {
      setIsConfirmed(true);
      focusConfirmed();
    }
  }

  const openAfterGoogle = useEffectEvent((read: AccountDeletionOutcome) => {
    onOutcomeRead?.();
    const outcomeRefusal = getProofOutcomeRefusal({ outcome: read, email });
    void openWith({ isConfirmed: outcomeRefusal === undefined, refusal: outcomeRefusal });
  });

  useEffect(() => {
    if (outcome !== undefined) {
      openAfterGoogle(outcome);
    }
  }, [outcome]);

  /** Closes the dialog that is open and gives the focus back to the card. */
  function close(): void {
    if (isDeletingRef.current) {
      return;
    }
    googleProof.cancel();
    resetConfirmation();
    setOpenDialog(undefined);
    focusOpenButton();
  }

  /** Tells the only admin of a team what to do first, with the team as it is now. */
  async function openOnlyAdminDialog(shown: DeletionPreviewResponse): Promise<void> {
    const latest = await queryClient.query(deletionPreviewQueryOptions()).catch(() => undefined);
    resetConfirmation();
    setPreview(toOnlyAdminPreview({ preview: shown, latest }));
    setOpenDialog('onlyAdmin');
  }

  /** Tells the sign-in page how the deletion ended, and closes the session of the app. */
  async function leaveWith(result: DeletionResult): Promise<void> {
    deletionResultStore.getState().announce(result);
    await leaveSession({ to: AFTER_LOGOUT_PATH });
  }

  /** Sends the deletion with its proof, then leaves the app or shows the refusal. */
  async function send(request: DeletionRequest): Promise<void> {
    isDeletingRef.current = true;
    setIsDeleting(true);
    try {
      await deleteAccount(request);
    } catch (error) {
      if (mayBeDeletedRef.current && isSessionRefused(error)) {
        await leaveWith('unconfirmed');
        return;
      }
      if (!(error instanceof ApiError)) {
        mayBeDeletedRef.current = true;
      } else if (error.status < SERVER_ERROR_STATUS) {
        mayBeDeletedRef.current = false;
      }
      if (isLastAdminRefusal(error) && preview !== undefined) {
        await openOnlyAdminDialog(preview);
      } else {
        showRefusal(getDeletionRefusal({ error, wasConfirmed: isConfirmed }));
      }
      isDeletingRef.current = false;
      setIsDeleting(false);
      return;
    }
    await leaveWith('deleted');
  }

  /** Sends the proof at hand: the one of Google, or the password once it follows its rules. */
  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (isDeletingRef.current) {
      return;
    }
    setRefusal(undefined);
    if (isConfirmed) {
      void send({ password: null });
      return;
    }
    if (!hasPassword) {
      showRefusal(DELETION_REFUSALS.googleProofMissing);
      return;
    }
    void form.handleSubmit(({ password }) => send({ password }))(event);
  }

  return {
    preview,
    openDialog,
    isReading,
    isDeleting,
    isConfirmed,
    isStartingGoogle: googleProof.isStarting,
    refusal,
    form,
    open: () => void openWith(NEW_CONFIRMATION),
    close,
    submit,
    confirmWithGoogle: () => {
      setRefusal(undefined);
      void googleProof.start();
    },
    openButtonRef,
    googleButtonRef,
    confirmedRef,
    refusalRef,
  };
}
