import { useCallback, useState } from 'react';

import type { ForgotPasswordStep } from '../../types';

/** Parameters of {@link useForgotPasswordFlow}. */
export interface UseForgotPasswordFlowParams {
  /**
   * Token of the link that opened the page: the page starts on the new password with one, on the
   * request of a link without.
   */
  token?: string;
}

/** Where the user stands in the password reset. */
interface FlowState {
  /** Step shown. */
  step: ForgotPasswordStep;
  /** Address of the last request of a link, for "Vérifiez votre boîte mail"; empty before. */
  email: string;
  /** Whether the page came back to the request because the link no longer works. */
  isLinkInvalid: boolean;
  /** Whether the user left the first step, so that the title of the next one takes the focus. */
  hasMoved: boolean;
}

/** What {@link useForgotPasswordFlow} gives to the password reset page. */
export interface ForgotPasswordFlow extends FlowState {
  /** Shows "Vérifiez votre boîte mail" once a link is asked for the address. */
  showSent: (email: string) => void;
  /** Shows "Mot de passe modifié" once the new password is saved. */
  showDone: () => void;
  /** Goes back to the request of a link, telling that the link no longer works. */
  showInvalidLink: () => void;
}

/**
 * Steps of the password reset page, as in the ForgotPassword mockup: the request of a link leads
 * to "Vérifiez votre boîte mail"; the link leads to the new password, then to "Mot de passe
 * modifié", or back to the request when it no longer works. Give the page a new key when the
 * token changes, so that it starts again.
 *
 * @param params The token of the link that opened the page.
 * @returns The current step, its data, and how to move on.
 */
export function useForgotPasswordFlow({
  token,
}: UseForgotPasswordFlowParams = {}): ForgotPasswordFlow {
  const [state, setState] = useState<FlowState>(() => ({
    step: token === undefined ? 'request' : 'reset',
    email: '',
    isLinkInvalid: false,
    hasMoved: false,
  }));

  const showSent = useCallback((email: string) => {
    setState({ step: 'sent', email, isLinkInvalid: false, hasMoved: true });
  }, []);

  const showDone = useCallback(() => {
    setState((current) => ({ ...current, step: 'done', hasMoved: true }));
  }, []);

  const showInvalidLink = useCallback(() => {
    setState((current) => ({ ...current, step: 'request', isLinkInvalid: true, hasMoved: true }));
  }, []);

  return { ...state, showSent, showDone, showInvalidLink };
}
